
'use server';

/**
 * @fileOverview Creates a PayPal order for a one-time payment.
 *
 * - createPayPalOrder - A function that handles the creation of a PayPal order.
 * - CreatePayPalOrderInput - The input type for the createPayPalOrder function.
 * - CreatePayPalOrderOutput - The return type for the createPayPalOrder function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
const paypal = require('@paypal/paypal-server-sdk');

const CreatePayPalOrderInputSchema = z.object({
  price: z.coerce.number().positive(),
  userId: z.string().min(1, 'User ID cannot be empty.'),
  email: z.string().email().min(1, 'Email cannot be empty.'),
});
export type CreatePayPalOrderInput = z.infer<typeof CreatePayPalOrderInputSchema>;

const CreatePayPalOrderOutputSchema = z.object({
  orderId: z.string().optional(),
  error: z.string().optional(),
});
export type CreatePayPalOrderOutput = z.infer<typeof CreatePayPalOrderOutputSchema>;

function getPayPalClient() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PayPal client ID or secret is not configured.');
  }
  
  const environment = new paypal.core.LiveEnvironment(clientId, clientSecret);
  return new paypal.core.PayPalHttpClient(environment);
}


export const createPayPalOrder = ai.defineFlow(
  {
    name: 'createPayPalOrderFlow',
    inputSchema: CreatePayPalOrderInputSchema,
    outputSchema: CreatePayPalOrderOutputSchema,
  },
  async (input) => {
    const { price, userId, email } = input;
    const client = getPayPalClient();
    const request = new paypal.orders.OrdersCreateRequest();
    
    request.prefer("return=representation");
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [
        {
          description: 'Mate+ Access (1 Month)',
          amount: {
            currency_code: 'EUR',
            value: price.toFixed(2),
          },
          custom_id: JSON.stringify({ userId, email }),
        },
      ],
      payer: {
        email_address: email,
      },
    });

    try {
      const response = await client.execute(request);
      return { orderId: response.result.id };
    } catch (err) {
      const error = err as Error;
      console.error("PayPal Error creating order:", error.message);
      return { error: 'An error occurred while creating the PayPal order.' };
    }
  }
);
