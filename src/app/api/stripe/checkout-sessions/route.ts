import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { adminDb } from '@/firebase/admin';
import { getOrCreateStripeCustomer } from '@/lib/stripe';

export async function POST(req: NextRequest) {
  let body;
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: 'Invalid or empty JSON body' }, { status: 400 });
  }

  const { userId, interval } = body;

  if (!userId || !interval || !['month', 'year'].includes(interval)) {
    return NextResponse.json({ error: 'A valid userId and interval (month/year) are required.' }, { status: 400 });
  }

  if (!adminDb) {
    console.error("Stripe API Error: Firebase Admin SDK not initialized.");
    return NextResponse.json({ error: 'The server is not configured correctly.' }, { status: 503 });
  }

  try {
    const userRef = adminDb.collection('users').doc(userId);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }
    const userEmail = userSnap.data()?.email;

    if (!userEmail) {
      return NextResponse.json({ error: 'User email is missing.' }, { status: 400 });
    }

    const appSettingsSnap = await adminDb.collection('app_settings').doc('general').get();
    const appSettings = appSettingsSnap.data();

    if (!appSettings) {
      throw new Error("App settings are not configured in the admin panel.");
    }
    
    const priceKey = interval === 'year' ? 'matePlusYearlyPrice' : 'matePlusMonthlyPrice';
    const priceAmount = appSettings[priceKey];

    if (typeof priceAmount !== 'number' || priceAmount <= 0) {
      throw new Error(`Price for the ${interval}ly plan is not correctly configured.`);
    }
    
    const customerId = await getOrCreateStripeCustomer(userId, userEmail, userRef);
    if (!customerId) {
        throw new Error('Could not create or retrieve Stripe customer.');
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
    const success_url = `${appUrl}/subscription?session_id={CHECKOUT_SESSION_ID}`;
    const cancel_url = `${appUrl}/subscription`;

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
              description: `Full access to all premium features of EngineerMate for one ${interval}.`,
            },
            unit_amount: Math.round(priceAmount * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      success_url,
      cancel_url,
      metadata: {
        userId,
        interval,
      },
    });

    if (!session.id) {
      throw new Error('Failed to create a valid Stripe session.');
    }
    
    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error("POST /api/stripe/checkout-sessions failed:", err);
    return NextResponse.json({ error: err.message || "An unknown error occurred." }, { status: 500 });
  }
}
