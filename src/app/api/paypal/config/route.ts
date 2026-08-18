import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || process.env.PAYPAL_CLIENT_ID || 'sb';
  const environment = process.env.PAYPAL_ENVIRONMENT || 'live';
  
  return NextResponse.json({
    clientId,
    environment,
    currency: 'EUR',
  });
}
