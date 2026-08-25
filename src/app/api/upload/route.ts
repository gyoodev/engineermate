import { NextRequest, NextResponse } from 'next/server';
import { getGofileConfig, getBestGofileServer, uploadFileToGofile, sanitizeGofileFolderId, DEFAULT_GOFILE_FOLDER_ID } from '@/lib/gofile';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const maxDuration = 60;

/**
 * GET: Returns client upload parameters and active storage server
 * allowing browsers to upload directly to Gofile without Vercel 4.5MB payload limits.
 */
export async function GET() {
  try {
    const config = await getGofileConfig();

    if (config && config.gofileEnabled === false) {
      return NextResponse.json(
        {
          success: false,
          error: 'Gofile file uploading service is currently disabled in system settings.',
        },
        { status: 503 }
      );
    }

    const server = await getBestGofileServer(config?.gofileServer);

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

    const cleanFolderId = sanitizeGofileFolderId(config?.gofileFolderId) || DEFAULT_GOFILE_FOLDER_ID;

    return NextResponse.json({
      success: true,
      uploadUrl,
      token: (config?.gofileApiToken || '').trim(),
      folderId: cleanFolderId,
      server,
    });
  } catch (error: any) {
    console.error('[API /api/upload GET Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to retrieve upload parameters.',
      },
      { status: 500 }
    );
  }
}

/**
 * POST: Server-side proxy upload (fallback)
 */
export async function POST(req: NextRequest) {
  try {
    const config = await getGofileConfig();

    if (config && config.gofileEnabled === false) {
      return NextResponse.json(
        {
          success: false,
          error: 'Gofile file uploading service is currently disabled in system settings.',
        },
        { status: 503 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        {
          success: false,
          error: 'No valid file provided in upload request.',
        },
        { status: 400 }
      );
    }

    const rawFileName = (file as any).name || 'upload_' + Date.now();
    const mimeType = (file as any).type || 'application/octet-stream';
    const rawFolderId = (formData.get('folderId') as string) || config?.gofileFolderId || DEFAULT_GOFILE_FOLDER_ID;
    const cleanFolderId = sanitizeGofileFolderId(rawFolderId) || DEFAULT_GOFILE_FOLDER_ID;

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult = await uploadFileToGofile(
      buffer,
      rawFileName,
      {
        ...(config || {}),
        gofileFolderId: cleanFolderId,
      },
      mimeType
    );

    if (!uploadResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: uploadResult.error || 'Failed to upload file to Gofile.',
          server: uploadResult.server,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      file: uploadResult.data,
      server: uploadResult.server,
    });
  } catch (error: any) {
    console.error('[API /api/upload Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal server error processing file upload.',
      },
      { status: 500 }
    );
  }
}
