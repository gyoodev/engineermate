'use server';

/**
 * @fileOverview Creates a PayPal order for a one-time payment for the Mate+ plan.
 *
 * - createPayPalOrder - A function that handles the creation of a PayPal order.
 * - CreatePayPalOrderInput - The input type for the createPayPalOrder function.
 * - CreatePayPalOrderOutput - The return type for the createPayPalOrder function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { createPayPalOrderOnServer } from '@/lib/paypal';

// 1. Define a robust schema for input validation.
const CreatePayPalOrderInputSchema = z.object({
  price: z.coerce.number().positive("Price must be a positive number."),
  email: z.string().email("A valid email is required."),
  userId: z.string().min(1, "User ID is required."),
});
export type CreatePayPalOrderInput = z.infer<typeof CreatePayPalOrderInputSchema>;

const CreatePayPalOrderOutputSchema = z.object({
  orderId: z.string().optional(),
  error: z.string().optional(),
});
export type CreatePayPalOrderOutput = z.infer<typeof CreatePayPalOrderOutputSchema>;

// 2. Define the Genkit flow.
export const createPayPalOrder = ai.defineFlow(
  {
    name: 'createPayPalOrderFlow',
    inputSchema: CreatePayPalOrderInputSchema,
    outputSchema: CreatePayPalOrderOutputSchema,
  },
  async (input) => {
    const { price, email, userId } = input;
    try {
      const { orderId } = await createPayPalOrderOnServer({
        price,
        email,
        userId,
        currency: 'EUR',
      });
      console.log(`Successfully created PayPal order ${orderId} for user ${userId}`);
      return { orderId };
    } catch (err: any) {
      console.error(`PayPal Error creating order for user ${userId}:`, err.message || err);
      return { error: err.message || 'An error occurred while creating the PayPal order.' };
    }
  }
);
