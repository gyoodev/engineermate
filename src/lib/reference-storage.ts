import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { adminDb } from "@/firebase/admin";
import { randomUUID } from "node:crypto";
import type { WriteBatch } from "firebase-admin/firestore";

const types = {
  pdf: ["application/pdf", "255044462d"],
  png: ["image/png", "89504e470d0a1a0a"],
  jpg: ["image/jpeg", "ffd8ff"],
} as const;
export const validFile = (name: string) =>
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(pdf|jpg|png)$/.test(name);
export function referenceName(file: File, bytes: Buffer) {
  if (!bytes.length || bytes.length > 4194304) return null;
  for (const [ext, [mime, magic]] of Object.entries(types)) {
    if (
      (!file.type || file.type === "application/octet-stream" || file.type === mime) &&
      file.name
        .toLowerCase()
        .replace(/\.jpeg$/, ".jpg")
        .endsWith(`.${ext}`) &&
      bytes.subarray(0, magic.length / 2).toString("hex") === magic
    )
      return `${randomUUID()}.${ext}`;
  }
  return null;
}

// Vercel functions have no persistent writable filesystem. Keep their files in
// the app's own database, below Firestore's 1 MiB per-document limit.
export const referenceDatabase = process.env.VERCEL === "1" ||
  (process.env.VERCEL !== "0" && !!(process.env.VERCEL_ENV || process.env.VERCEL_URL));
function directory(published: boolean) {
  return join(
    process.cwd(),
    published ? "public/library/reference" : ".reference-review",
  );
}
function record(name: string, published: boolean) {
  return adminDb
    .collection(published ? "library_public" : "library_review")
    .doc(name);
}
export async function saveReference(
  name: string,
  bytes: Buffer,
  published = false,
  transaction?: WriteBatch,
) {
  if (!validFile(name)) throw new Error("Invalid filename");
  if (!referenceDatabase) {
    const dir = directory(published);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), bytes, { flag: "wx" });
    return;
  }
  const ref = record(name, published);
  const batch = transaction ?? adminDb.batch();
  batch.create(ref, { size: bytes.length });
  for (let i = 0; i < bytes.length; i += 786432)
    batch.create(ref.collection("parts").doc(String(i / 786432)), {
      bytes: bytes.subarray(i, i + 786432),
    });
  if (!transaction) await batch.commit();
}
export async function loadReference(name: string, published: boolean) {
  if (!validFile(name)) return null;
  if (!referenceDatabase)
    return readFile(join(directory(published), name)).catch((err) => {
      if (err.code === "ENOENT") return null;
      throw err;
    });
  const ref = record(name, published);
  const info = await ref.get();
  if (!info.exists) return null;
  const parts = await ref.collection("parts").orderBy("__name__").get();
  const bytes = Buffer.concat(parts.docs.map((p) => p.get("bytes")));
  if (bytes.length !== info.get("size")) throw new Error("Incomplete file");
  return bytes;
}
export async function removeReference(name: string, published: boolean) {
  if (!validFile(name)) throw new Error("Invalid filename");
  if (!referenceDatabase) return rm(join(directory(published), name), { force: true });
  await adminDb.recursiveDelete(record(name, published));
}
export async function downloadReference(name: string, published: boolean) {
  const bytes = await loadReference(name, published);
  if (!bytes) return new Response(null, { status: 404 });
  const ext = name.split(".").pop() as keyof typeof types;
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": types[ext][0],
      "Content-Disposition": `attachment; filename="${name}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
      "Cache-Control": published ? "public, max-age=300" : "private, no-store",
    },
  });
}
