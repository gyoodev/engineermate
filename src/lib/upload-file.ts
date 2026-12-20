import { getAuth } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

type UploadResponse = {
  success: boolean;
  error?: string;
  file?: {
    downloadPage: string;
    fileName: string;
    fileId: string;
    directLink?: string;
    url?: string;
    uploadId?: string;
    size?: number;
    contentType?: string;
  };
};

export async function uploadFileViaApi(
  file: File,
  progress?: (n: number) => void,
  reference?: { title: string; categoryId: string; description?: string },
): Promise<UploadResponse> {
  const auth=getAuth();
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error("Sign in before uploading.");
  if (
    !file.size ||
    file.size > 4194304 ||
    !/\.(pdf|png|jpe?g)$/i.test(file.name)
  )
    throw new Error("Select a PDF, PNG or JPEG up to 4 MiB.");
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", reference ? "/api/reference" : "/api/upload");
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.responseType = "json";
    xhr.timeout = 75000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        progress?.(Math.round((100 * e.loaded) / e.total));
    };
    xhr.onload = async () => {
      if (xhr.status !== 200 || !xhr.response?.success) {
        reject(new Error(xhr.response?.error || (xhr.status===413?"Maximum file size: 4 MiB.":`Upload rejected (HTTP ${xhr.status}).`)));
        return;
      }
      try {
        const uploaded = xhr.response.file;
        if (!uploaded?.uploadId || !uploaded.url || !auth.currentUser) {
          throw new Error("Upload metadata is incomplete.");
        }
        // Only the link and ownership metadata are stored in Firestore.
        // The file bytes remain exclusively on storage.to.
        await setDoc(doc(getFirestore(), "user_uploads", uploaded.uploadId), {
          id: uploaded.uploadId,
          userId: auth.currentUser.uid,
          userEmail: auth.currentUser.email || null,
          fileId: uploaded.fileId,
          fileName: uploaded.fileName,
          fileUrl: uploaded.url,
          downloadUrl: uploaded.url,
          previewUrl: uploaded.url,
          storage: "storage.to",
          size: uploaded.size || file.size,
          contentType: uploaded.contentType || file.type || "application/octet-stream",
          expiresAt: uploaded.expiresAt || null,
          createdDate: serverTimestamp(),
        });
        resolve(xhr.response);
      } catch {
        reject(new Error("File uploaded, but its profile record could not be saved."));
      }
    };
    xhr.onerror = xhr.ontimeout = () =>
      reject(new Error("Upload interrupted."));
    const form = new FormData();
    if (reference) {
      form.append("title", reference.title);
      form.append("categoryId", reference.categoryId);
      form.append("description", reference.description || "");
    }
    form.append("file", file);
    xhr.send(form);
  });
}
