import { requestUser } from "@/lib/request-user";
import { newUploadId, uploadToStorageTo } from "@/lib/storage-to";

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
    if (!process.env.STORAGE_TO_API_KEY && !process.env.STORAGE_TO_TOKEN)
      return fail(503, "File storage is not configured.");
    const uploaded = await uploadToStorageTo(
      bytes,
      file.name,
      file.type || "application/octet-stream",
    );
    const uploadId = newUploadId();
    return Response.json({
      success: true,
      file: {
        downloadPage: uploaded.url,
        directLink: uploaded.url,
        url: uploaded.url,
        fileId: uploaded.id,
        fileName: uploaded.filename,
        size: uploaded.size,
        contentType: uploaded.contentType,
        uploadId,
        userId: user.uid,
        userEmail: user.email || null,
        expiresAt: uploaded.expiresAt || null,
      },
    });
  } catch (error) {
    console.error("User file upload failed", {
      code: (error as { code?: string }).code || "unknown",
    });
    return fail(503, "Could not upload the file. Please try again.");
  }
}
