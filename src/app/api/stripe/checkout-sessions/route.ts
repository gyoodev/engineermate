
import { NextRequest, NextResponse } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { getOrCreateStripeCustomer } from '@/lib/stripe';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  let body;
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: 'Invalid or empty JSON body' }, { status: 400 });
  }

  const { userId, interval } = body || {};

  try {
    if (!userId || !interval || !['month', 'year'].includes(interval)) {
      return NextResponse.json({ error: 'Missing or invalid required parameters: userId, interval' }, { status: 400 });
    }
    
    const userRef = adminDb.collection('users').doc(userId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new Error('User not found in Firestore.');
    }
    const userData = userSnap.data();
    if (!userData || !userData.email) {
        throw new Error('User email not found in Firestore.');
    }

    const customerId = await getOrCreateStripeCustomer(userId, userData.email, userRef);
    
    if (!customerId) {
        throw new Error('Could not create or retrieve Stripe customer.');
    }

    const appSettingsSnap = await adminDb.collection('app_settings').doc('general').get();
    const appSettings = appSettingsSnap.data();

    if (!appSettings) {
        throw new Error("App settings are not configured in the admin panel.");
    }
    
    let amount;
    if (interval === 'month') {
        amount = appSettings.matePlusMonthlyPrice;
        if (amount === undefined || typeof amount !== 'number' || amount <= 0) {
            throw new Error(`Price for the monthly plan is not correctly configured.`);
        }
    } else { // year
        amount = appSettings.matePlusYearlyPrice;
        if (amount === undefined || typeof amount !== 'number' || amount <= 0) {
             throw new Error(`Price for the yearly plan is not correctly configured.`);
        }
    }

    const successUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/profile?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/subscription`;

    // Create a one-time payment session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer: customerId,
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `EngineerMate Mate+ (${interval})`,
              description: `One-time payment for access to Mate+ features.`,
            },
            unit_amount: Math.round(amount * 100), // Amount in cents
          },
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        firebaseUID: userId,
        planInterval: interval,
      }
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    return NextResponse.json({ error: 'Failed to create checkout session: ' + errorMessage }, { status: 500 });
  }
}
