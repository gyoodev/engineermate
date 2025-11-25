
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

const CreateCheckoutSessionInputSchema = z.object({
  userId: z.string().describe('The ID of the user initiating the payment.'),
  userEmail: z.string().email().describe('The email of the user.'),
  price: z.coerce.number(),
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


export const createCheckoutSession = ai.defineFlow(
  {
    name: 'createCheckoutSessionFlow',
    inputSchema: CreateCheckoutSessionInputSchema,
    outputSchema: CreateCheckoutSessionOutputSchema,
  },
  async (input) => {
    const { userId, userEmail, price } = input;
    
    // Use NEXT_PUBLIC_VERCEL_URL for production, otherwise fallback to localhost
    const host = process.env.NEXT_PUBLIC_VERCEL_URL || 'localhost:9002';
    const protocol = host.startsWith('localhost') ? 'http' : 'https';
    const origin = `${protocol}://${host}`;

    try {
      const priceInCents = Math.round(price * 100);
      
      if (priceInCents < 50) { // Stripe's minimum charge is €0.50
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
