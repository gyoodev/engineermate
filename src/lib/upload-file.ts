import { getAuth } from "firebase/auth";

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
    xhr.onload = () => {
      if (xhr.status !== 200 || !xhr.response?.success) {
        reject(new Error(xhr.response?.error || (xhr.status===413?"Maximum file size: 4 MiB.":`Upload rejected (HTTP ${xhr.status}).`)));
        return;
      }
      // Reference submissions are private until review and return no share link.
      if (!reference && (!xhr.response.file?.uploadId || !xhr.response.file.downloadPage)) {
        reject(new Error("Upload metadata is incomplete."));
        return;
      }
      resolve(xhr.response);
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
