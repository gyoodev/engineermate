import { NextRequest, NextResponse } from 'next/server';
import { getGofileConfig, getBestGofileServer, uploadFileToGofile, GofileConfig } from '@/lib/gofile';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { configOverride } = body;

    const dbConfig = await getGofileConfig();
    const config: GofileConfig = {
      ...(dbConfig || {}),
      ...(configOverride || {}),
    };

    // 1. Test Server Discovery
    const startTime = Date.now();
    const server = await getBestGofileServer(config.gofileServer);
    const latency = Date.now() - startTime;

    // 2. Perform a test upload with a small text file
    const testContent = `EngineerMate Gofile.io Integration Test\nTimestamp: ${new Date().toISOString()}\nServer: ${server}\nAPI Token Configured: ${Boolean(config.gofileApiToken)}`;
    const testBlob = new Blob([testContent], { type: 'text/plain' });
    const testFileName = `engineermate_test_${Date.now()}.txt`;

    const uploadRes = await uploadFileToGofile(testBlob, testFileName, config);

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

    return NextResponse.json({
      success: true,
      message: `Gofile API test successful! File uploaded to storage server ${server}.`,
      server,
      latency: `${latency}ms`,
      data: uploadRes.data,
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
