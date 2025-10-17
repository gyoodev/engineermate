
import { NextRequest, NextResponse } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { getOrCreateStripeCustomer } from '@/lib/stripe';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  try {
    const { priceId, userId, userEmail } = await req.json();

    if (!userId || !priceId || !userEmail) {
      return NextResponse.json({ error: 'Missing required parameters: userId, priceId, userEmail' }, { status: 400 });
    }
    
    const userRef = adminDb.collection('users').doc(userId);
    const customerId = await getOrCreateStripeCustomer(userId, userEmail, userRef);
    
    if (!customerId) {
        throw new Error('Could not create or retrieve Stripe customer.');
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
      }
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    return NextResponse.json({ error: 'Failed to create checkout session: ' + err.message }, { status: 500 });
  }
}
