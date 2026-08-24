export interface UploadResponse {
  success: boolean;
  file?: {
    downloadPage: string;
    code: string;
    fileId: string;
    fileName: string;
    parentFolder?: string;
    directLink?: string;
    md5?: string;
  };
  server?: string;
  error?: string;
}

export type UploadProgressCallback = (percent: number) => void;

/**
 * Uploads a file from client to /api/upload with real-time percentage progress callback.
 */
export function uploadFileViaApi(
  file: File,
  onProgress?: UploadProgressCallback,
  folderId?: string
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file, file.name);
    if (folderId) {
      formData.append('folderId', folderId);
    }

    xhr.open('POST', '/api/upload', true);

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const percent = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (onProgress) {
        onProgress(100);
      }

      try {
        const data: UploadResponse = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.success) {
          resolve(data);
        } else {
          reject(new Error(data.error || `Upload failed with HTTP ${xhr.status}: ${xhr.statusText || 'Server Error'}`));
        }
      } catch (err: any) {
        reject(new Error(`Invalid response from upload server (${xhr.statusText || xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during file upload. Please verify your connection.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('File upload timed out. Please try again.'));
    };

    xhr.send(formData);
  });
}
