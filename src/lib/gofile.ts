import { adminDb } from '@/firebase/admin';

export interface GofileConfig {
  gofileEnabled?: boolean;
  gofileApiToken?: string;
  gofileFolderId?: string;
  gofileServer?: string;
}

export interface GofileUploadResult {
  success: boolean;
  data?: {
    downloadPage: string;
    code: string;
    parentFolder?: string;
    fileId: string;
    fileName: string;
    md5?: string;
    guestToken?: string;
    directLink?: string;
  };
  error?: string;
  server?: string;
}

/**
 * Loads Gofile configuration from Firestore (app_settings/general) with fallback to env
 */
export async function getGofileConfig(): Promise<GofileConfig | null> {
  try {
    if (!adminDb) {
      return {
        gofileEnabled: true,
        gofileApiToken: process.env.GOFILE_API_TOKEN || '',
        gofileFolderId: process.env.GOFILE_FOLDER_ID || '',
        gofileServer: process.env.GOFILE_SERVER || 'auto',
      };
    }

    const settingsDoc = await adminDb.collection('app_settings').doc('general').get();
    if (!settingsDoc.exists) {
      return {
        gofileEnabled: true,
        gofileApiToken: process.env.GOFILE_API_TOKEN || '',
        gofileFolderId: process.env.GOFILE_FOLDER_ID || '',
        gofileServer: process.env.GOFILE_SERVER || 'auto',
      };
    }

    const data = settingsDoc.data() || {};

    return {
      gofileEnabled: data.gofileEnabled !== undefined ? Boolean(data.gofileEnabled) : true,
      gofileApiToken: (data.gofileApiToken || process.env.GOFILE_API_TOKEN || '').trim(),
      gofileFolderId: (data.gofileFolderId || process.env.GOFILE_FOLDER_ID || '').trim(),
      gofileServer: (data.gofileServer || process.env.GOFILE_SERVER || 'auto').trim(),
    };
  } catch (error) {
    console.error('[Gofile] Failed to load config from Firestore:', error);
    return {
      gofileEnabled: true,
      gofileApiToken: process.env.GOFILE_API_TOKEN || '',
      gofileFolderId: process.env.GOFILE_FOLDER_ID || '',
      gofileServer: process.env.GOFILE_SERVER || 'auto',
    };
  }
}

/**
 * Queries Gofile API for the best available upload server
 */
export async function getBestGofileServer(serverPreference: string = 'auto'): Promise<string> {
  if (serverPreference && serverPreference !== 'auto' && serverPreference.trim() !== '') {
    return serverPreference.trim();
  }

  // 1. Modern /servers endpoint
  try {
    const res = await fetch('https://api.gofile.io/servers', {
      method: 'GET',
      headers: {
        'User-Agent': 'EngineerMate-Platform/1.0',
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const json = await res.json();
      if (json.status === 'ok' && json.data?.servers && json.data.servers.length > 0) {
        const topServer = json.data.servers[0]?.name;
        if (topServer) return topServer;
      }
    }
  } catch (err) {
    console.warn('[Gofile] /servers lookup failed, trying /getServer:', err);
  }

  // 2. Legacy /getServer endpoint
  try {
    const res = await fetch('https://api.gofile.io/getServer', {
      method: 'GET',
      headers: {
        'User-Agent': 'EngineerMate-Platform/1.0',
      },
      cache: 'no-store',
    });

    if (res.ok) {
      const json = await res.json();
      if (json.status === 'ok' && json.data?.server) {
        return json.data.server;
      }
    }
  } catch (err) {
    console.warn('[Gofile] /getServer lookup failed:', err);
  }

  // Default global load balancer
  return 'upload';
}

/**
 * Uploads file stream / blob to Gofile API
 */
export async function uploadFileToGofile(
  file: Blob | Buffer,
  fileName: string,
  config?: GofileConfig,
  mimeType?: string
): Promise<GofileUploadResult> {
  try {
    const activeConfig = config || (await getGofileConfig()) || {};
    const server = await getBestGofileServer(activeConfig.gofileServer);

    // Sanitize filename to avoid undici / HTTP header character errors
    const safeFileName = fileName ? fileName.replace(/[\r\n\t"]/g, '_').trim() : 'upload.bin';

    const formData = new FormData();

    if (Buffer.isBuffer(file)) {
      formData.append(
        'file',
        new Blob([file], { type: mimeType || 'application/octet-stream' }),
        safeFileName
      );
    } else {
      formData.append('file', file, safeFileName);
    }

    if (activeConfig.gofileApiToken && activeConfig.gofileApiToken.trim() !== '') {
      formData.append('token', activeConfig.gofileApiToken.trim());
    }

    if (activeConfig.gofileFolderId && activeConfig.gofileFolderId.trim() !== '') {
      formData.append('folderId', activeConfig.gofileFolderId.trim());
    }

    // Build correct upload URL
    let uploadUrl = 'https://upload.gofile.io/uploadfile';
    if (server && server !== 'auto' && server !== 'upload') {
      if (server.startsWith('http://') || server.startsWith('https://')) {
        uploadUrl = server.endsWith('/uploadfile') || server.endsWith('/uploadFile')
          ? server
          : `${server.replace(/\/+$/, '')}/uploadfile`;
      } else {
        const cleanServer = server.replace(/\.gofile\.io$/, '').replace(/^https?:\/\//, '');
        uploadUrl = `https://${cleanServer}.gofile.io/uploadfile`;
      }
    }

    const headers: Record<string, string> = {
      'User-Agent': 'EngineerMate-Platform/1.0',
    };

    if (activeConfig.gofileApiToken && activeConfig.gofileApiToken.trim() !== '') {
      headers['Authorization'] = `Bearer ${activeConfig.gofileApiToken.trim()}`;
    }

    const response = await fetch(uploadUrl, {
      method: 'POST',
      body: formData,
      headers,
    });

    const responseText = await response.text();
    let result: any = null;
    try {
      result = JSON.parse(responseText);
    } catch {
      return {
        success: false,
        error: `Gofile returned non-JSON response (${response.status}): ${responseText.slice(0, 150)}`,
        server,
      };
    }

    if (!response.ok || result.status !== 'ok' || !result.data) {
      return {
        success: false,
        error: result?.status || result?.error || `Gofile returned error (${response.status})`,
        server,
      };
    }

    return {
      success: true,
      data: {
        downloadPage: result.data.downloadPage || `https://gofile.io/d/${result.data.code || result.data.fileId}`,
        code: result.data.code || result.data.fileId || '',
        parentFolder: result.data.parentFolder,
        fileId: result.data.fileId || result.data.id || '',
        fileName: result.data.fileName || fileName,
        md5: result.data.md5,
        guestToken: result.data.guestToken,
        directLink: result.data.directLink,
      },
      server,
    };
  } catch (error: any) {
    console.error('[Gofile Upload Error]:', error);
    return {
      success: false,
      error: error.message || 'An error occurred during Gofile file upload.',
    };
  }
}
