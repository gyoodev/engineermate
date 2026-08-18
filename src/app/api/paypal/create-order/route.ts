import { NextRequest, NextResponse } from 'next/server';
import { createPayPalOrderOnServer } from '@/lib/paypal';
import { adminDb } from '@/firebase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const { price, email, userId, currency = 'EUR' } = await req.json();

    if (!price || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields: price or userId.' },
        { status: 400 }
      );
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      return NextResponse.json(
        { error: 'Invalid subscription price specified.' },
        { status: 400 }
      );
    }

    // Verify user exists in Firestore
    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User account not found.' }, { status: 404 });
    }

    const userEmail = email || userDoc.data()?.email || 'customer@engineermate.com';

    // Directly call the PayPal API server implementation
    const result = await createPayPalOrderOnServer({
      price: numPrice,
      email: userEmail,
      userId,
      currency: currency.toUpperCase(),
    });

    if (!result.orderId) {
      return NextResponse.json(
        { error: 'Failed to obtain an order ID from PayPal.' },
        { status: 500 }
      );
    }

    console.log(`[PayPal Order Created]: orderId=${result.orderId} for userId=${userId}, price=${numPrice}`);

    // Return the created order ID
    return NextResponse.json({ id: result.orderId });
  } catch (error: any) {
    console.error('Error creating PayPal order:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error while initializing PayPal order.' },
      { status: 500 }
    );
  }
}
