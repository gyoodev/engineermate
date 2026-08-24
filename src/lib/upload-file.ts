export interface UploadResponse {
  success: boolean;
  file?: {
    downloadPage: string;
    code: string;
    fileId: string;
    fileName: string;
    parentFolder?: string;
    directLink?: string;
  };
  server?: string;
  error?: string;
}

/**
 * Uploads a file from client to /api/upload (which relays to Gofile.io)
 */
export async function uploadFileViaApi(file: File, folderId?: string): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (folderId) {
    formData.append('folderId', folderId);
  }

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'File upload failed');
  }

  return data;
}
