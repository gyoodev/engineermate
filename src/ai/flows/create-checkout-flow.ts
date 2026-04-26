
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
const paypal = require('@paypal/paypal-server-sdk');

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


// 2. Function to get the PayPal client with proper environment configuration.
function getPayPalClient() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const paypalEnv = process.env.PAYPAL_ENVIRONMENT || 'live';

  if (!clientId || !clientSecret) {
    console.error("CRITICAL: PayPal client ID or secret is not configured.");
    throw new Error('PayPal client ID or secret is not configured.');
  }
  
  const environment = paypalEnv === 'sandbox'
    ? new paypal.core.SandboxEnvironment(clientId, clientSecret)
    : new paypal.core.LiveEnvironment(clientId, clientSecret);
    
  return new paypal.core.PayPalHttpClient(environment);
}


// 3. Define the new, streamlined Genkit flow.
export const createPayPalOrder = ai.defineFlow(
  {
    name: 'createPayPalOrderFlow',
    inputSchema: CreatePayPalOrderInputSchema,
    outputSchema: CreatePayPalOrderOutputSchema,
  },
  async (input) => {
    const { price, email, userId } = input;
    const client = getPayPalClient();
    const request = new paypal.orders.OrdersCreateRequest();
    
    request.prefer("return=representation");
    
    // 4. Create the request body for PayPal's API.
    request.requestBody({
      intent: 'CAPTURE',
      purchase_units: [
        {
          description: 'Mate+ Access (1 Month)',
          amount: {
            currency_code: 'EUR',
            value: price.toFixed(2), // Ensure price is formatted as a string with two decimal places.
          },
          // 5. Securely embed userId and email for webhook processing.
          custom_id: JSON.stringify({ userId, email }),
        },
      ],
      payer: {
        email_address: email, // Explicitly set the payer's email.
      },
    });

    // 6. Execute the request with clear error handling.
    try {
      const response = await client.execute(request);
      if (response.result.id) {
        console.log(`Successfully created PayPal order ${response.result.id} for user ${userId}`);
        return { orderId: response.result.id };
      } else {
        throw new Error("No order ID returned from PayPal.");
      }
    } catch (err) {
      const error = err as Error;
      console.error(`PayPal Error creating order for user ${userId}:`, error.message);
      return { error: 'An error occurred while creating the PayPal order.' };
    }
  }
);
