import { requestUser } from "@/lib/request-user";
import { randomUUID } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/firebase/admin";
import { MegaError, uploadToMega } from "@/lib/mega";

export const maxDuration = 60;
const fail = (status: number, error: string) =>
  Response.json({ success: false, error }, { status });

export async function POST(req: Request) {
  const user = await requestUser(req, true).catch(() => undefined);
  if (user === undefined) return fail(503, "Account service unavailable.");
  if (!user) return fail(401, "Sign in required.");
  const size = Number(req.headers.get("content-length"));
  if (size > 4259840)
    return fail(413, "Maximum file size: 4 MiB.");
  try {
    const file = (await req.formData()).get("file");
    if (!file || typeof file === "string" || file.size > 4194304)
      return fail(400, "Invalid file.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const valid = [
      [/\.pdf$/i, "application/pdf", "255044462d"],
      [/\.png$/i, "image/png", "89504e470d0a1a0a"],
      [/\.jpe?g$/i, "image/jpeg", "ffd8ff"],
    ] as const;
    if (
      !valid.some(
        ([ext, mime, signature]) =>
          ext.test(file.name) &&
          (!file.type || file.type === "application/octet-stream" || file.type === mime) &&
          bytes.subarray(0, signature.length / 2).toString("hex") === signature,
      )
    )
      return fail(415, "Expected PDF, PNG or JPEG.");
    const uploadId = randomUUID();
    const metadata = {
      userId: user.uid,
      userEmail: user.email || null,
      storage: "mega",
      size: file.size,
      contentType: file.type || "application/octet-stream",
      expiresAt: null,
    };
    const uploaded = await uploadToMega(bytes, file.name, {
      async record({ fileId, fileName, url }) {
        await adminDb.collection("user_uploads").doc(uploadId).create({
          ...metadata, id: uploadId, fileId, fileName,
          fileUrl: url, downloadUrl: url, previewUrl: url,
          createdDate: FieldValue.serverTimestamp(),
        });
      },
    });
    return Response.json({
      success: true, file: { ...metadata, ...uploaded, uploadId, directLink: uploaded.url },
    });
  } catch (error) {
    if (error instanceof MegaError) return fail(503, error.message);
    return fail(503, "Could not upload the file. Please try again.");
  }
}
