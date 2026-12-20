import { afterEach, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";

vi.mock("@/firebase/admin", () => ({ adminDb: {} }));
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
