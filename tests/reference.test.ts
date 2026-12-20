import { afterEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

const mocks=vi.hoisted(()=>({batch:vi.fn(),collection:vi.fn(),quota:vi.fn()}));
vi.mock("@/firebase/admin", () => ({ adminDb: {batch:mocks.batch,collection:mocks.collection} }));
vi.mock("@/lib/request-user",()=>({requestUser:async()=>({uid:"member"}),consumeQuota:mocks.quota}));
vi.mock("firebase-admin/firestore",()=>({FieldValue:{serverTimestamp:()=>new Date()}}));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

it("keeps a pending file private and serves approved documents from the host", async () => {
  vi.stubEnv("VERCEL", "0");
  const storage = await import("../src/lib/reference-storage");
  const dir = await mkdtemp(join(tmpdir(), "reference-test-"));
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(dir);
  try {
    const bytes = Buffer.from("%PDF-1.6\nexample");
    const name = storage.referenceName(
      new File([bytes], "manual.pdf", { type: "application/pdf" }),
      bytes,
    )!;
    expect(name).toMatch(/\.pdf$/);
    await storage.saveReference(name, bytes);
    expect((await storage.downloadReference(name, true)).status).toBe(404);
    const pending = await storage.loadReference(name, false);
    await storage.saveReference(name, pending!, true);
    await storage.removeReference(name, false);
    expect(await storage.loadReference(name, false)).toBeNull();
    const response = await storage.downloadReference(name, true);
    expect(response.headers.get("content-disposition")).toContain("attachment");
    expect(await response.text()).toBe(bytes.toString());
    await expect(
      storage.saveReference(name, bytes, true),
    ).rejects.toMatchObject({ code: "EEXIST" });
  } finally {
    cwd.mockRestore();
    await rm(dir, { recursive: true, force: true });
  }
});

it("rejects forged formats, oversized documents and unsafe paths", async () => {
  const { referenceName, validFile } =
    await import("../src/lib/reference-storage");
  const file = new File([""], "manual.pdf", { type: "application/pdf" });
  expect(referenceName(file, Buffer.from("<html>"))).toBeNull();
  expect(referenceName(file, Buffer.alloc(4194305))).toBeNull();
  expect(validFile(`../${randomUUID()}.pdf`)).toBe(false);
  expect(validFile(`${randomUUID()}.html`)).toBe(false);
});

it("accepts a streamed PDF on Vercel and commits all chunks and submission together",{timeout:30000},async()=>{
  vi.stubEnv("VERCEL","1");
  const {POST}=await import("../src/app/api/reference/route");
  const batch={create:vi.fn(),commit:vi.fn()};
  mocks.batch.mockReturnValue(batch);
  mocks.quota.mockResolvedValue(true);
  mocks.collection.mockImplementation((path:string)=>({doc:(id:string)=>({
    path:`${path}/${id}`,get:async()=>({exists:true}),collection:(name:string)=>({doc:(index:string)=>({path:`${path}/${id}/${name}/${index}`})})
  })}));
  const form=new FormData();
  form.append("file",new File(["%PDF-1.6",new Uint8Array(4194296)],"guide.pdf",{type:"application/octet-stream"}));
  form.append("title","Guide");
  form.append("categoryId","manuals");
  const req=new Request("https://example.org/api/reference",{method:"POST",body:form});
  expect(req.headers.has("content-length")).toBe(false);
  expect((await POST(req)).status).toBe(200);
  expect(batch.commit).toHaveBeenCalledTimes(1);
  expect(batch.create).toHaveBeenCalledTimes(8);
  expect(batch.create).toHaveBeenLastCalledWith(expect.objectContaining({path:expect.stringMatching(/^reference_contributions\//)}),expect.objectContaining({status:"pending",userId:"member"}));
});

it("reports a server credential failure without exposing details",async()=>{
  const {POST}=await import("../src/app/api/reference/route");
  mocks.quota.mockRejectedValueOnce({code:7,message:'private details'});
  vi.spyOn(console,'error').mockImplementation(()=>{});
  const res=await POST(new Request("https://example.org/api/reference",{method:"POST"}));
  expect(res.status).toBe(503);
  const body=await res.text();
  expect(body).toContain("quota");
  expect(body).not.toContain("private details");
});
