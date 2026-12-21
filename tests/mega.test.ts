import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Storage } from "megajs";
import { POST as upload } from "../src/app/api/upload/route";
import { POST as testMega } from "../src/app/api/admin/test-mega/route";
import { megaFolderId } from "../src/lib/mega-folder";

const mock = vi.hoisted(() => ({
  collection: vi.fn(), requestUser: vi.fn(), requestAdmin: vi.fn(),
  saveSession: vi.fn(), record: vi.fn(), transport: vi.fn(),
}));
vi.mock("@/firebase/admin", () => ({ adminDb: { collection: mock.collection } }));
vi.mock("@/lib/request-user", () => mock);
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => 123 } }));

const session = { key: Buffer.alloc(16).toString("base64url"), sid: "test-session", name: "Test", user: "test-user" };
let saved: typeof session | undefined;
let settings: { megaEnabled?: boolean; megaFolderId?: string };
let destination: string;

function attachment(value = "%PDF-1.6") {
  const form = new FormData();
  form.set("file", new File([value], "drawing.pdf", { type: "application/pdf" }));
  return new Request("https://example.org/api/upload", { method: "POST", body: form });
}
function check(body: object = {}) {
  return testMega(new Request("https://example.org/api/admin/test-mega", {
    method: "POST", body: JSON.stringify(body),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("MEGA_EMAIL", "");
  vi.stubEnv("MEGA_PASSWORD", "");
  saved = session;
  settings = { megaFolderId: "Ab12Cd34" };
  destination = "";
  mock.requestUser.mockResolvedValue({ uid: "owner", email: "owner@example.org" });
  mock.requestAdmin.mockResolvedValue({ uid: "admin" });
  mock.collection.mockImplementation((name: string) => ({
    doc: () => ({
      get: async () => ({ data: () => name === "app_settings" ? settings : saved }),
      set: mock.saveSession, create: mock.record,
    }),
  }));
  // Exercise the real MEGAJS session restore, upload stream and file link.
  // Only network responses and Firebase are simulated.
  vi.stubGlobal("fetch", mock.transport);
  mock.transport.mockImplementation(async (url: string, init: RequestInit) => {
    if (url === "https://uploads.example.org/0") return new Response("mock-file-handle");
    const [cmd] = JSON.parse(String(init.body));
    switch (cmd.a) {
      case "f": return Response.json([{ ok: [], f: [
        { h: "rootnode", t: 2 }, { h: "Ab12Cd34", p: "rootnode", t: 1 },
      ] }]);
      case "u": return Response.json([{ p: "https://uploads.example.org" }]);
      case "p":
        destination = cmd.t;
        return Response.json([{ f: [{ ...cmd.n[0], h: "filenode", p: cmd.t }] }]);
      case "l": return Response.json(["publicid"]);
      case "d": return Response.json([0]);
      default: throw Error("Unexpected MEGA request");
    }
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("preserves the full MEGA share link in the attachment and profile", async () => {
  const response = await upload(attachment());
  const { file } = await response.json();
  expect(response.status).toBe(200);
  expect(destination).toBe("Ab12Cd34");
  expect(file.downloadPage).toMatch(/^https:\/\/mega.nz\/file\/publicid#[\w-]+$/);
  expect(file).toMatchObject({ fileId: "filenode", fileName: "drawing.pdf", url: file.downloadPage });
  expect(mock.record).toHaveBeenCalledWith(expect.objectContaining({
    storage: "mega", userId: "owner", id: file.uploadId, fileUrl: file.url, downloadUrl: file.url,
  }));
  expect(JSON.stringify(file)).not.toContain(session.sid);
  expect(mock.saveSession).not.toHaveBeenCalled();
});

it("rejects unauthorized and invalid uploads before calling MEGA", async () => {
  mock.requestAdmin.mockResolvedValue(null);
  mock.requestUser.mockResolvedValueOnce(null);
  expect((await check()).status).toBe(403);
  expect((await upload(attachment())).status).toBe(401);
  expect((await upload(attachment("wrong format"))).status).toBe(415);
  expect(mock.transport).not.toHaveBeenCalled();
  expect(mock.record).not.toHaveBeenCalled();
});

it("removes the uploaded file when the profile write fails", async () => {
  mock.record.mockRejectedValueOnce(new Error("private Firestore error"));
  const response = await upload(attachment());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private Firestore error");
  expect(JSON.parse(mock.transport.mock.lastCall?.[1].body)[0]).toMatchObject({ a: "d", n: "filenode" });
});

it("allows only the admin test while disabled and honors the unsaved folder", async () => {
  settings.megaEnabled = false;
  expect((await upload(attachment())).status).toBe(503);
  expect(mock.transport).not.toHaveBeenCalled();
  expect((await check({ folderId: "" })).status).toBe(200);
  expect(destination).toBe("rootnode");
  expect(mock.record).not.toHaveBeenCalled();
  expect(mock.saveSession).not.toHaveBeenCalled();
});

it("never silently redirects a missing or public folder to the drive root", async () => {
  expect(megaFolderId(" https://mega.nz/fm/Ab12Cd34/ ")).toBe("Ab12Cd34");
  expect(megaFolderId("https://mega.nz/folder/Ab12Cd34#secret")).toBeNull();
  expect((await check({ folderId: "notfound" })).status).toBe(503);
  expect(destination).toBe("");
});

it("connects only after a test and saves no password, SDK options or two-factor code", async () => {
  saved = undefined;
  expect((await upload(attachment())).status).toBe(503);
  const connect = { email: "test@example.org", password: "mock-password", secondFactorCode: "123456" };
  // Simulate account login with a working MEGAJS session.
  const login = vi.spyOn(Storage.prototype, "login").mockImplementation(function (this: Storage, cb) {
    const restored = Storage.fromJSON({ ...session, options: { ...this.options } });
    Object.assign(this, { key: restored.key, aes: restored.aes, sid: session.sid, name: session.name, user: session.user });
    void this.reload().then(() => cb?.(null, this));
    return this.ready;
  });
  const response = await check({ connect });
  expect(login).toHaveBeenCalledOnce();
  expect(response.status).toBe(200);
  expect(mock.saveSession).toHaveBeenCalledWith(session);
  const text = await response.text();
  for (const secret of [session.sid, session.key, connect.password, connect.secondFactorCode]) {
    expect(text).not.toContain(secret);
  }
});

it("does not leak provider errors or change the session on failure", async () => {
  mock.transport.mockRejectedValue(new Error("private provider details"));
  const response = await check();
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("private provider details");
  expect(mock.saveSession).not.toHaveBeenCalled();
  expect(mock.record).not.toHaveBeenCalled();
});
