import { adminDb } from "@/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import { requestAdmin } from "@/lib/request-user";
import {
  downloadReference,
  loadReference,
  referenceDatabase,
  removeReference,
  saveReference,
  validFile,
} from "@/lib/reference-storage";

type Context = { params: { file: string } };
async function review(req: Request, { params: { file } }: Context) {
  if (!(await requestAdmin(req, true).catch(() => null)))
    return new Response(null, { status: 403 });
  if (!validFile(file)) return new Response(null, { status: 404 });
  const ref = adminDb.collection("reference_contributions").doc(file);
  const snap = await ref.get();
  const item = snap.data();
  if (!item || item.storage !== "host" || item.fileId !== file)
    return new Response(null, { status: 404 });
  const approved = item.status === "approved";
  if (req.method === "GET") return downloadReference(file, approved);
  if (req.method === "DELETE") {
    // Deleting an approved submission leaves its published article intact.
    await ref.delete({ lastUpdateTime: snap.updateTime });
    await removeReference(file, false);
    return new Response(null, { status: 204 });
  }
  if (approved) return new Response(null, { status: 204 });
  const bytes = await loadReference(file, false);
  if (!bytes) return new Response(null, { status: 404 });
  const section = adminDb.collection("reference_sections").doc(item.categoryId);
  if (!(await section.get()).exists) return new Response(null, { status: 409 });
  const url = `/library/reference/${file}`;
  const batch = adminDb.batch();
  await saveReference(file, bytes, true,batch);
  batch.create(section.collection("articles").doc(file), {
    id: file,
    title: { en: item.title, bg: item.title },
    content: {
      en: item.description || item.title,
      bg: item.description || item.title,
    },
    fileUrl: url,
    directLink: url,
    fileName: item.fileName,
    fileId: file,
    order: 99,
    createdAt: FieldValue.serverTimestamp(),
  });
  batch.update(
    ref,
    {
      status: "approved",
      fileUrl: url,
      directLink: url,
      approvedAt: FieldValue.serverTimestamp(),
      publishedSectionId: item.categoryId,
    },
    { lastUpdateTime: snap.updateTime },
  );
  try {
    await batch.commit();
  } catch (error) {
    if(!referenceDatabase)await removeReference(file, true);
    throw error;
  }
  // Publication is already committed. A failed cleanup must not report the
  // whole operation as failed, but it should still be visible in the logs.
  try {
    await removeReference(file, false);
  } catch (error) {
    console.error("Reference staging cleanup failed", (error as { code?: string }).code);
  }
  return new Response(null, { status: 204 });
}
export { review as GET, review as POST, review as DELETE };
