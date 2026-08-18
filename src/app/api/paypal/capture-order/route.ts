import { NextRequest, NextResponse } from 'next/server';
import { capturePayPalOrderOnServer, activateUserMatePlus } from '@/lib/paypal';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const { orderId, userId } = await req.json();

    if (!orderId) {
      return NextResponse.json(
        { error: 'Missing required field: orderId.' },
        { status: 400 }
      );
    }

    // 1. Capture payment with PayPal REST API
    const captureResult = await capturePayPalOrderOnServer(orderId);

    if (captureResult.status !== 'COMPLETED') {
      return NextResponse.json(
        {
          error: `Payment status is ${captureResult.status}, not COMPLETED.`,
          status: captureResult.status,
        },
        { status: 400 }
      );
    }

    const targetUserId = captureResult.userId || userId;
    let activationSucceeded = false;
    let activationError: string | null = null;

    // 2. Attempt atomic server-side Firestore subscription activation
    if (targetUserId) {
      try {
        await activateUserMatePlus({
          userId: targetUserId,
          email: captureResult.email,
          captureId: captureResult.captureId,
          orderId: captureResult.orderId,
          amount: captureResult.amount,
          currency: captureResult.currency,
          gateway: 'paypal',
        });
        activationSucceeded = true;
      } catch (err: any) {
        console.warn('[PayPal Capture Note]: Server-side Firestore activation warning:', err.message || err);
        activationError = err.message || 'Database synchronization deferred to client.';
      }
    }

    console.log(`[PayPal Capture Completed]: orderId=${orderId}, captureId=${captureResult.captureId}, user=${targetUserId}, activated=${activationSucceeded}`);

    // Return successful response so client can finalize UX immediately
    return NextResponse.json({
      success: true,
      captureId: captureResult.captureId,
      orderId: captureResult.orderId,
      status: captureResult.status,
      userId: targetUserId,
      amount: captureResult.amount,
      currency: captureResult.currency,
      activatedOnServer: activationSucceeded,
      activationNote: activationError,
    });
  } catch (error: any) {
    console.error('Error capturing PayPal order:', error.message || error);
    return NextResponse.json(
      { error: error.message || 'Failed to capture PayPal payment.' },
      { status: 500 }
    );
  }
}
