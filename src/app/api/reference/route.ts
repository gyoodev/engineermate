import { adminDb } from "@/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { consumeQuota, requestUser } from "@/lib/request-user";
import {
  referenceName,
  referenceDatabase,
  removeReference,
  saveReference,
} from "@/lib/reference-storage";
import { z } from "zod";

export const maxDuration=60;

async function readForm(req:Request) {
  // Some reverse proxies stream multipart requests without Content-Length.
  const reader=req.body?.getReader();
  if(!reader) throw new Error("Missing multipart body");
  let length=0;
  const chunks:Uint8Array[]=[];
  while(true){
    const {value,done}=await reader.read();
    if(done)break;
    length+=value.byteLength;
    if(length>4259840){
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new Response(new Uint8Array(Buffer.concat(chunks)),{headers:{"Content-Type":req.headers.get("content-type")||""}}).formData();
}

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
  if (length > 4259840)
    return fail(413, "Maximum file size: 4 MiB.");
  let stage="quota";
  try {
    if (!(await consumeQuota(user.uid, "reference", 6)))
      return fail(429, "Retry in a minute.");
    stage="multipart";
    const form = await readForm(req);
    if(!form)return fail(413,"Maximum file size: 4 MiB.");
    const file = form.get("file");
    const fields = schema.safeParse(Object.fromEntries(form));
    if (!fields.success || !file || typeof file === "string")
      return fail(400, "Check the document details.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const fileId = referenceName(file, bytes);
    if (!fileId) return fail(415, "Expected PDF, JPEG or PNG up to 4 MiB.");
    stage="section";
    if (
      !(
        await adminDb
          .collection("reference_sections")
          .doc(fields.data.categoryId)
          .get()
      ).exists
    )
      return fail(400, "Please choose an existing section.");
    stage="storage";
    const batch=adminDb.batch();
    await saveReference(fileId, bytes,false,batch);
    try {
      stage="commit";
      batch.create(adminDb
        .collection("reference_contributions")
        .doc(fileId),{
          ...fields.data,
          fileId,
          fileName: file.name.slice(0, 255),
          storage: "host",
          userId: user.uid,
          userEmail: user.email || null,
          status: "pending",
          createdDate: FieldValue.serverTimestamp(),
        });
      await batch.commit();
    } catch (error) {
      if(!referenceDatabase)await removeReference(fileId, false);
      throw error;
    }
    return Response.json({ success: true });
  } catch (error) {
    const {code,message}=error as {code?:number|string;message?:string};
    console.error("Reference upload failed", {stage,code,storage:referenceDatabase?"firestore":"disk"});
    if(stage==="multipart")return fail(400,"Invalid upload. Select the file again.");
    if(code==="EROFS" || code==="EACCES")return fail(503,"The upload folder is read-only. Check the hosting configuration.");
    if(code===7 || code===16 || /credential|invalid_grant|permission|unauthenticated/i.test(message||""))
      return fail(503,`Firebase Admin cannot access Firestore (${stage}). Check server credentials and permissions.`);
    if(code===8)return fail(503,"Firestore quota exceeded. Retry later.");
    return fail(503,`Reference storage unavailable (${stage}). Please retry later.`);
  }
}
