import { NextRequest, NextResponse } from 'next/server';
import { createPayPalOrderOnServer } from '@/lib/paypal';
import { adminDb } from '@/firebase/admin';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest) {
  try {
    const { price, email, userId, currency = 'EUR' } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'Missing required field: userId.' },
        { status: 400 }
      );
    }

    let numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      if (adminDb) {
        try {
          const settingsDoc = await adminDb.collection('app_settings').doc('general').get();
          if (settingsDoc.exists) {
            const s = settingsDoc.data();
            if (s?.matePlusDiscountEnabled && typeof s?.matePlusDiscountPrice === 'number' && s.matePlusDiscountPrice > 0) {
              numPrice = s.matePlusDiscountPrice;
            } else if (typeof s?.matePlusPrice === 'number' && s.matePlusPrice > 0) {
              numPrice = s.matePlusPrice;
            }
          }
        } catch (e) {
          console.error('[PayPal Create Order]: Failed to load price from settings:', e);
        }
      }
    }

    if (isNaN(numPrice) || numPrice <= 0) {
      numPrice = 9.99;
    }

    let userEmail = email || 'customer@engineermate.com';

    // Optional user email enrichment if available
    try {
      if (adminDb) {
        const userDoc = await adminDb.collection('users').doc(userId).get();
        if (userDoc.exists && userDoc.data()?.email) {
          userEmail = userDoc.data()?.email;
        }
      }
    } catch (e) {
      // Non-blocking lookup note
      console.log('[PayPal Create Order]: Proceeding with client-provided user email.');
    }

    // Call PayPal gateway to initialize order
    const result = await createPayPalOrderOnServer({
      price: numPrice,
      email: userEmail,
      userId,
      currency: currency.toUpperCase(),
    });

    if (!result.orderId) {
      return NextResponse.json(
        { error: 'Failed to obtain order ID from PayPal payment gateway.' },
        { status: 500 }
      );
    }

    console.log(`[PayPal Order Created Successfully]: orderId=${result.orderId}, userId=${userId}, price=${numPrice}`);

    return NextResponse.json({ id: result.orderId });
  } catch (error: any) {
    console.error('[PayPal Create Order Error]:', error.message || error);
    return NextResponse.json(
      { error: error.message || 'Failed to initialize PayPal order with gateway.' },
      { status: 500 }
    );
  }
}
