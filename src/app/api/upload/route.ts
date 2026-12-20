import { consumeQuota, requestUser } from "@/lib/request-user";
import { getGofileConfig, uploadFileToGofile } from "@/lib/gofile";

export const maxDuration = 60;
const fail = (status: number, error: string) =>
  Response.json({ success: false, error }, { status });

export async function POST(req: Request) {
  const user = await requestUser(req);
  if (!user) return fail(401, "Sign in required.");
  const size = Number(req.headers.get("content-length"));
  if (!(size > 0 && size <= 4259840))
    return fail(413, "Maximum file size: 4 MiB.");
  try {
    if (!(await consumeQuota(user.uid, "upload", 6)))
      return fail(429, "Retry in a minute.");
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
          file.type === mime &&
          bytes.subarray(0, signature.length / 2).toString("hex") === signature,
      )
    )
      return fail(415, "Expected PDF, PNG or JPEG.");
    const config = await getGofileConfig();
    if (config?.gofileEnabled === false || !config?.gofileApiToken)
      return fail(503, "Storage unavailable.");
    const result = await uploadFileToGofile(
      bytes,
      file.name,
      config,
      file.type,
    );
    if (!result.success || !result.data) return fail(502, "Upload failed.");
    const { downloadPage, fileId, fileName, directLink } = result.data;
    return Response.json({
      success: true,
      file: { downloadPage, fileId, fileName, directLink },
    });
  } catch {
    return fail(500, "Upload failed.");
  }
}
