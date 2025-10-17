
import { NextRequest, NextResponse } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { getOrCreateStripeCustomer, getOrCreateStripeProduct, createStripePrice } from '@/lib/stripe';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const { amount, interval, userId, userEmail } = await req.json();

    if (!userId || !userEmail || amount === undefined || !interval) {
      return NextResponse.json({ error: 'Missing required parameters: userId, userEmail, amount, interval' }, { status: 400 });
    }
    
    const userRef = adminDb.collection('users').doc(userId);
    const customerId = await getOrCreateStripeCustomer(userId, userEmail, userRef);
    
    if (!customerId) {
        throw new Error('Could not create or retrieve Stripe customer.');
    }
    
    const appSettingsRef = adminDb.collection('app_settings').doc('general');
    const appSettingsSnap = await appSettingsRef.get();
    let appSettings = appSettingsSnap.data();

    let productId = appSettings?.stripeProductId;
    
    if (!productId) {
        productId = await getOrCreateStripeProduct('Mate+ Plan', appSettingsRef);
    }
    
    if (!productId) {
        throw new Error('Could not create or retrieve Stripe Product ID.');
    }

    const priceId = await createStripePrice(productId, amount, interval);
    if (!priceId) {
        throw new Error('Could not create Stripe Price.');
    }
    

    const successUrl = 'https://engineermate.vercel.app/profile?session_id={CHECKOUT_SESSION_ID}';
    const cancelUrl = 'https://engineermate.vercel.app/subscription';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        firebaseUID: userId,
        priceId: priceId,
      }
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    return NextResponse.json({ error: 'Failed to create checkout session: ' + err.message }, { status: 500 });
  }
}
