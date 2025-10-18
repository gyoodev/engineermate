
import { NextRequest, NextResponse } from 'next/headers';
import { stripe } from '@/lib/stripe';
import { getOrCreateStripeCustomer } from '@/lib/stripe';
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

    const successUrl = 'https://engineermate.vercel.app/profile?session_id={CHECKOUT_SESSION_ID}';
    const cancelUrl = 'https://engineermate.vercel.app/subscription';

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
              description: `One-time payment for ${interval === 'month' ? '1-month' : '1-year'} access to Mate+ features.`,
            },
            unit_amount: Math.round(amount * 100), // Amount in cents
          },
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      // Pass the interval and user ID in metadata to be used by the webhook
      metadata: {
        firebaseUID: userId,
        planInterval: interval, // 'month' or 'year'
      }
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    // Add more detailed error logging
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
    return NextResponse.json({ error: 'Failed to create checkout session: ' + errorMessage }, { status: 500 });
  }
}
