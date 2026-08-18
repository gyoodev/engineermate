import { NextRequest, NextResponse } from 'next/server';
import { capturePayPalOrderOnServer, activateUserMatePlus } from '@/lib/paypal';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const { orderId, userId } = await req.json();

    if (!orderId) {
      return NextResponse.json(
        { error: 'Missing required field: orderId.' },
        { status: 400 }
      );
    }

    // Capture payment with PayPal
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

    // Determine target user ID
    const targetUserId = captureResult.userId || userId;
    if (!targetUserId) {
      console.error(`Cannot activate Mate+: No userId associated with order ${orderId}`);
      return NextResponse.json(
        { error: 'Cannot activate subscription: User ID not found.' },
        { status: 400 }
      );
    }

    // Verify user exists in Firestore
    const userDoc = await adminDb.collection('users').doc(targetUserId).get();
    if (!userDoc.exists) {
      console.error(`User ${targetUserId} not found in Firestore for order ${orderId}`);
      return NextResponse.json(
        { error: 'User account not found.' },
        { status: 404 }
      );
    }

    // Activate Mate+ plan and record payment & subscription
    const activationResult = await activateUserMatePlus({
      userId: targetUserId,
      email: captureResult.email,
      captureId: captureResult.captureId,
      orderId: captureResult.orderId,
      amount: captureResult.amount,
      currency: captureResult.currency,
      gateway: 'paypal',
    });

    return NextResponse.json({
      success: true,
      captureId: captureResult.captureId,
      status: captureResult.status,
      alreadyProcessed: activationResult.alreadyProcessed,
    });
  } catch (error: any) {
    console.error('Error capturing PayPal order:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to capture PayPal order.' },
      { status: 500 }
    );
  }
}
