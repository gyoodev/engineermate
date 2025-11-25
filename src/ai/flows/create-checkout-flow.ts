
'use server';

/**
 * @fileOverview Creates a Stripe Checkout session for a one-time payment.
 *
 * - createCheckoutSession - A function that handles the creation of a checkout session.
 * - CreateCheckoutSessionInput - The input type for the createCheckoutSession function.
 * - CreateCheckoutSessionOutput - The return type for the createCheckoutSession function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';

const CreateCheckoutSessionInputSchema = z.object({
  userId: z.string().describe('The ID of the user initiating the payment.'),
  userEmail: z.string().email().describe('The email of the user.'),
});
export type CreateCheckoutSessionInput = z.infer<typeof CreateCheckoutSessionInputSchema>;

const CreateCheckoutSessionOutputSchema = z.object({
  sessionId: z.string().optional(),
  error: z.string().optional(),
});
export type CreateCheckoutSessionOutput = z.infer<typeof CreateCheckoutSessionOutputSchema>;


const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

async function getMatePlusPrice(): Promise<number> {
    try {
        const settingsRef = adminDb.collection('app_settings').doc('general');
        const doc = await settingsRef.get();
        if (doc.exists) {
            const data = doc.data();
            // Use discount price if it's a positive number, otherwise use regular price.
            if (data?.matePlusDiscountPrice && data.matePlusDiscountPrice > 0) {
                return data.matePlusDiscountPrice;
            }
            return data?.matePlusPrice || 9.99; // Default price if not set
        }
        return 9.99; // Default price if settings doc doesn't exist
    } catch (error) {
        console.error("Error fetching price from Firestore:", error);
        return 9.99; // Fallback default price on error
    }
}


export const createCheckoutSession = ai.defineFlow(
  {
    name: 'createCheckoutSessionFlow',
    inputSchema: CreateCheckoutSessionInputSchema,
    outputSchema: CreateCheckoutSessionOutputSchema,
  },
  async (input) => {
    const { userId, userEmail } = input;
    const host = process.env.HOST || 'http://localhost:9002';
    const origin = host.startsWith('http') ? host : `https://${host}`;

    try {
      // Correctly await the price from Firestore.
      const price = await getMatePlusPrice();
      // Convert the price to cents for Stripe.
      const priceInCents = Math.round(price * 100);
      
      // Add validation to ensure the price is not below Stripe's minimum.
      if (priceInCents < 50) {
        return { error: `The subscription price of €${price.toFixed(2)} is below Stripe's minimum of €0.50.` };
      }

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'eur',
              product_data: {
                name: 'Mate+ Access (1 Month)',
                description: 'One-time payment for 1 month of full access to all premium features on EngineerMate.',
              },
              // Use the dynamically fetched and calculated price.
              unit_amount: priceInCents,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${origin}/subscription?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/subscription?canceled=true`,
        client_reference_id: userId,
        customer_email: userEmail,
        metadata: {
          userId: userId,
        },
        payment_intent_data: {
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
      console.error(`Stripe Error creating checkout session for user ${userId}:`, error.message);
      return { error: 'An error occurred while creating the checkout session.' };
    }
  }
);
