import { adminDb } from "@/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { consumeQuota, requestUser } from "@/lib/request-user";
import {
  referenceName,
  removeReference,
  saveReference,
} from "@/lib/reference-storage";
import { z } from "zod";

const schema = z.object({
  title: z.string().trim().min(2).max(200),
  categoryId: z
    .string()
    .min(1)
    .max(200)
    .regex(/^[^/]+$/),
  description: z.string().max(8000).default(""),
});
const fail = (status: number, error: string) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const user = await requestUser(req, true).catch(() => undefined);
  if (user === undefined) return fail(503, "Account service unavailable.");
  if (!user || user.firebase?.sign_in_provider === "anonymous")
    return fail(401, "Sign in before uploading.");
  const length = Number(req.headers.get("content-length"));
  if (!(length > 0 && length <= 4259840))
    return fail(413, "Maximum file size: 4 MiB.");
  try {
    if (!(await consumeQuota(user.uid, "reference", 6)))
      return fail(429, "Retry in a minute.");
    const form = await req.formData();
    const file = form.get("file");
    const fields = schema.safeParse(Object.fromEntries(form));
    if (!fields.success || !file || typeof file === "string")
      return fail(400, "Check the document details.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const fileId = referenceName(file, bytes);
    if (!fileId) return fail(415, "Expected PDF, JPEG or PNG up to 4 MiB.");
    if (
      !(
        await adminDb
          .collection("reference_sections")
          .doc(fields.data.categoryId)
          .get()
      ).exists
    )
      return fail(400, "Please choose an existing section.");
    await saveReference(fileId, bytes);
    try {
      await adminDb
        .collection("reference_contributions")
        .doc(fileId)
        .create({
          ...fields.data,
          fileId,
          fileName: file.name.slice(0, 255),
          storage: "host",
          userId: user.uid,
          userEmail: user.email || null,
          status: "pending",
          createdDate: FieldValue.serverTimestamp(),
        });
    } catch (error) {
      await removeReference(fileId, false);
      throw error;
    }
    return Response.json({ success: true });
  } catch (error) {
    console.error(
      "Reference upload failed",
      (error as NodeJS.ErrnoException).code,
    );
    return fail(500, "Could not save your document. Please try again.");
  }
}
