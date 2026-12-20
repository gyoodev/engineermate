import { requestAdmin } from '@/lib/request-user';
import { NextRequest, NextResponse } from 'next/server';
import { getGofileConfig, getBestGofileServer, uploadFileToGofile, GofileConfig, sanitizeGofileFolderId, DEFAULT_GOFILE_FOLDER_ID } from '@/lib/gofile';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  let user;
  try {
    user = await requestAdmin(req, true);
  } catch (error) {
    const projectMismatch =
      error instanceof Error &&
      /incorrect "(aud|iss)" claim/i.test(error.message);
    return NextResponse.json(
      {
        error: projectMismatch
          ? 'Firebase project mismatch. The browser and server Firebase projects must be identical.'
          : 'Firebase session verification failed. Check project and Admin permissions.',
      },
      { status: 503 },
    );
  }
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  try {
    const body = await req.json().catch(() => ({}));
    const { configOverride } = body;

    const dbConfig = await getGofileConfig();
    const rawConfig: GofileConfig = {
      ...(dbConfig || {}),
      ...(configOverride || {}),
    };

    const cleanFolderId = sanitizeGofileFolderId(rawConfig.gofileFolderId) || DEFAULT_GOFILE_FOLDER_ID;
    const config: GofileConfig = {
      ...rawConfig,
      gofileFolderId: cleanFolderId,
    };

    // 1. Test Server Discovery
    const startTime = Date.now();
    const server = await getBestGofileServer(config.gofileServer);
    const latency = Date.now() - startTime;

    // 2. Perform a test upload with a small text file
    const testContent = `EngineerMate Gofile.io Integration Test\nTimestamp: ${new Date().toISOString()}\nServer: ${server}\nAPI Token Configured: ${Boolean(config.gofileApiToken)}\nFolder ID Configured: ${cleanFolderId || 'none'}`;
    const testBlob = new Blob([testContent], { type: 'text/plain' });
    const testFileName = `engineermate_test_${Date.now()}.txt`;

    const uploadRes = await uploadFileToGofile(testBlob, testFileName, config, 'text/plain');

    if (!uploadRes.success) {
      return NextResponse.json(
        {
          success: false,
          error: uploadRes.error || 'Failed to verify Gofile upload.',
          server,
          latency: `${latency}ms`,
        },
        { status: 500 }
      );
    }

    let folderStatusMsg = '';
    if (cleanFolderId) {
      if (!config.gofileApiToken) {
        folderStatusMsg = ' (Note: Gofile requires an Account API Token to target specific folders; file was uploaded in guest root)';
      } else if (uploadRes.data?.parentFolder === cleanFolderId) {
        folderStatusMsg = ` (Target Folder: ${cleanFolderId} verified)`;
      } else {
        folderStatusMsg = ` (Uploaded parent folder: ${uploadRes.data?.parentFolder || 'account root'})`;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Gofile API test successful! Uploaded to ${server}${folderStatusMsg}.`,
      server,
      latency: `${latency}ms`,
      data: uploadRes.data,
      folderId: cleanFolderId,
      parentFolder: uploadRes.data?.parentFolder,
    });
  } catch (error: any) {
    console.error('[Gofile Admin Test Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to perform Gofile connectivity test.',
      },
      { status: 500 }
    );
  }
}
