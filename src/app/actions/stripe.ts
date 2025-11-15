'use server';

import { headers } from 'next/headers';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

// Note: This is a placeholder price ID.
// In a real application, you would create a product and price in your Stripe dashboard
// and use the price ID here. For example, a monthly subscription for Mate+.
const MATE_PLUS_PRICE_ID = 'price_1PKOE5A3X4Yq6A5aQY6Z7W8E'; // Replace with your actual price ID

export async function createCheckoutSession(userId: string, email: string): Promise<{ sessionId: string } | { error: string }> {
  const headersList = headers();
  const origin = headersList.get('origin');
  
  if (!origin) {
    return { error: 'Could not determine the request origin.' };
  }

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: MATE_PLUS_PRICE_ID,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${origin}/profile?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscription`,
      // Pass the user's ID and email to the session so we can identify them in webhooks
      client_reference_id: userId,
      customer_email: email,
       subscription_data: {
        metadata: {
          userId: userId,
        },
      },
    });

    if (session.id) {
      return { sessionId: session.id };
    } else {
      return { error: 'Could not create a checkout session.' };
    }
  } catch (err) {
    const error = err as Error;
    console.error('Stripe Error:', error.message);
    return { error: 'An error occurred while creating the checkout session.' };
  }
}
