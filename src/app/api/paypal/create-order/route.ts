import { NextRequest, NextResponse } from 'next/server';
import { createPayPalOrder } from '@/ai/flows/create-checkout-flow';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const { price, email, userId } = await req.json();

    if (!price || !email || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields: price, email, or userId.' },
        { status: 400 }
      );
    }

    // You can optionally do some validation here before calling the flow
    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
        return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    // Call the Genkit flow or function to create the PayPal order
    const result = await createPayPalOrder({ price, email, userId });

    if (result.error || !result.orderId) {
      return NextResponse.json(
        { error: result.error || 'Failed to create order.' },
        { status: 500 }
      );
    }

    // Return the created order ID
    return NextResponse.json({ id: result.orderId });
  } catch (error: any) {
    console.error('Error creating PayPal order:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
