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

export const DEFAULT_GOFILE_FOLDER_ID = '807ac514-9af1-4118-8909-19af5759115c';

/**
 * Client-safe helper to sanitize Gofile folder ID input
 */
function sanitizeFolderId(folderId?: string): string {
  if (!folderId) return '';
  let clean = folderId.trim();
  clean = clean.replace(/^https?:\/\/(www\.)?gofile\.io\/(d|contents|f)\//i, '');
  clean = clean.replace(/^(\/d\/|\/contents\/|\/f\/)/i, '');
  clean = clean.replace(/\/+$/, '');
  return clean.trim();
}

/**
 * Uploads a file directly to Gofile's upload fleet (bypassing Vercel 4.5MB serverless limits)
 * with real-time percentage progress callback and proxy fallback.
 */
export async function uploadFileViaApi(
  file: File,
  onProgress?: UploadProgressCallback,
  customFolderId?: string
): Promise<UploadResponse> {
  // 1. Fetch active upload configuration & server endpoint from /api/upload
  let params: { uploadUrl: string; token?: string; folderId?: string; server?: string } | null = null;
  try {
    const paramsRes = await fetch('/api/upload', { cache: 'no-store' });
    if (paramsRes.ok) {
      params = await paramsRes.json();
    }
  } catch (err) {
    console.warn('[Upload] Could not fetch upload params, using default Gofile endpoint:', err);
  }

  const uploadUrl = params?.uploadUrl || 'https://upload.gofile.io/uploadfile';
  const token = params?.token ? params.token.trim() : '';
  const rawFolderId = customFolderId?.trim() || (params?.folderId ? params.folderId.trim() : '') || DEFAULT_GOFILE_FOLDER_ID;
  const folderId = sanitizeFolderId(rawFolderId) || DEFAULT_GOFILE_FOLDER_ID;

  // 2. Perform direct upload to Gofile using XMLHttpRequest with progress tracking
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', file, file.name);

    // Pass token and folderId in form body (avoids CORS preflight Authorization header rejection)
    if (token) {
      formData.append('token', token);
    }
    if (folderId) {
      formData.append('folderId', folderId);
    }

    xhr.open('POST', uploadUrl, true);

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
        const rawText = xhr.responseText || '';
        const cleanText = rawText.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
        reject(
          new Error(
            cleanText || `Gofile returned HTTP ${xhr.status}: ${xhr.statusText || 'Unexpected response'}`
          )
        );
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300 && (data.status === 'ok' || data.success) && data.data) {
        if (onProgress) {
          onProgress(100);
        }
        const fileData = data.data;
        resolve({
          success: true,
          file: {
            downloadPage: fileData.downloadPage || `https://gofile.io/d/${fileData.code || fileData.fileId}`,
            code: fileData.code || fileData.fileId || '',
            fileId: fileData.fileId || fileData.id || fileData.code || '',
            fileName: fileData.fileName || file.name,
            parentFolder: fileData.parentFolder,
            directLink: fileData.directLink,
            md5: fileData.md5,
          },
          server: params?.server || 'upload',
        });
      } else {
        const err = data.status || data.error || `Upload failed with HTTP ${xhr.status}`;
        reject(new Error(err));
      }
    };

    xhr.onerror = () => {
      // If direct client upload fails (e.g. adblocker), fallback to proxy /api/upload
      console.warn('[Upload] Direct upload failed, attempting fallback to /api/upload proxy...');
      const fallbackXhr = new XMLHttpRequest();
      const fallbackFormData = new FormData();
      fallbackFormData.append('file', file, file.name);
      if (folderId) fallbackFormData.append('folderId', folderId);

      fallbackXhr.open('POST', '/api/upload', true);
      if (fallbackXhr.upload && onProgress) {
        fallbackXhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            const percent = Math.min(99, Math.max(1, Math.round((event.loaded / event.total) * 100)));
            onProgress(percent);
          }
        };
      }

      fallbackXhr.onload = () => {
        try {
          const fallbackData = JSON.parse(fallbackXhr.responseText || '{}');
          if (fallbackXhr.status >= 200 && fallbackXhr.status < 300 && fallbackData.success) {
            if (onProgress) onProgress(100);
            resolve(fallbackData);
          } else {
            reject(new Error(fallbackData.error || `Upload failed (HTTP ${fallbackXhr.status})`));
          }
        } catch {
          reject(new Error(`Upload failed: ${fallbackXhr.statusText || 'Server Error'}`));
        }
      };

      fallbackXhr.onerror = () => {
        reject(new Error('Network error during file upload. Please check your internet connection.'));
      };

      fallbackXhr.send(fallbackFormData);
    };

    xhr.ontimeout = () => {
      reject(new Error('File upload timed out. Please try again.'));
    };

    xhr.send(formData);
  });
}
