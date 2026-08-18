import { NextResponse } from 'next/server';
import { getPayPalConfig } from '@/lib/paypal';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const config = await getPayPalConfig();
    return NextResponse.json({
      clientId: config.clientId || 'sb',
      environment: config.environment,
      currency: config.currency || 'EUR',
      email: config.email || '',
    });
  } catch (error: any) {
    console.error('[PayPal Config Error]:', error);
    return NextResponse.json({
      clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || process.env.PAYPAL_CLIENT_ID || 'sb',
      environment: process.env.PAYPAL_ENVIRONMENT || 'live',
      currency: 'EUR',
    });
  }
}
