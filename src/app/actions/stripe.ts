
'use server';

import { headers } from 'next/headers';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

export async function createCheckoutSession(userId: string, email: string): Promise<{ sessionId: string } | { error: string }> {
  const headersList = headers();
  const origin = headersList.get('origin');
  
  if (!origin) {
    return { error: 'Could not determine the request origin.' };
  }
  
  try {
    // Fetch dynamic price from Firestore settings
    const settingsDoc = await adminDb.collection('app_settings').doc('general').get();
    const settings = settingsDoc.data();
    
    let priceInCents = 999; // Default price of €9.99 in cents

    if (settings) {
      const discountPrice = settings.matePlusDiscountPrice;
      const regularPrice = settings.matePlusPrice;

      if (discountPrice && typeof discountPrice === 'number' && discountPrice > 0) {
        priceInCents = Math.round(discountPrice * 100);
      } else if (regularPrice && typeof regularPrice === 'number' && regularPrice > 0) {
        priceInCents = Math.round(regularPrice * 100);
      }
    }
    
    // Stripe requires a minimum charge, usually around 50 cents.
    if (priceInCents < 50) {
        // Fallback to default if price is invalid or too low, to prevent Stripe errors.
        console.warn(`Calculated price of ${priceInCents} cents is too low. Defaulting to 999 cents.`);
        priceInCents = 999;
    }


    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: 'Mate+ Subscription',
              description: 'Full access to all premium features on EngineerMate.',
            },
            unit_amount: priceInCents,
            recurring: {
              interval: 'month',
            },
          },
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
