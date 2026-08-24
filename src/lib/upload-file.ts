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
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        // Extract clean text if HTML/text error was returned
        const rawText = xhr.responseText || '';
        const cleanText = rawText.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
        reject(
          new Error(
            cleanText || `Upload server returned HTTP ${xhr.status}: ${xhr.statusText || 'Unexpected response'}`
          )
        );
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300 && data && data.success) {
        if (onProgress) {
          onProgress(100);
        }
        resolve(data);
      } else {
        reject(
          new Error(
            data?.error || `Upload failed with HTTP ${xhr.status}: ${xhr.statusText || 'Server Error'}`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error connecting to upload endpoint. Please check your internet connection.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('File upload timed out. Please try again.'));
    };

    xhr.send(formData);
  });
}
