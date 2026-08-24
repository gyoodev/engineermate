import { NextRequest, NextResponse } from 'next/server';
import { getGofileConfig, uploadFileToGofile } from '@/lib/gofile';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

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
    const folderId = (formData.get('folderId') as string) || config?.gofileFolderId;

    // Convert blob to Buffer to ensure reliable streaming across Node/undici runtimes
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploadResult = await uploadFileToGofile(
      buffer,
      rawFileName,
      {
        ...(config || {}),
        gofileFolderId: folderId,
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
