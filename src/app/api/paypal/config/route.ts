import { NextResponse } from 'next/server';
import { getPayPalConfig } from '@/lib/paypal';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const config = await getPayPalConfig();
    if (!config.clientId) {
      return NextResponse.json(
        { error: 'PayPal Client ID is not configured.' },
        { status: 503 },
      );
    }
    return NextResponse.json({
      clientId: config.clientId,
      environment: config.environment,
      currency: config.currency || 'EUR',
    });
  } catch (error) {
    console.error('[PayPal Config Error]:', error);
    return NextResponse.json(
      { error: 'PayPal configuration is unavailable.' },
      { status: 503 },
    );
  }
}
