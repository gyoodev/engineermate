
'use server';

import { client } from '@/lib/paypal';
import paypal from '@paypal/checkout-server-sdk';

export async function createPayPalOrder(plan: 'monthly' | 'yearly') {
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer("return=representation");
  request.requestBody({
    intent: 'CAPTURE',
    purchase_units: [
      {
        amount: {
          currency_code: 'EUR',
          value: plan === 'monthly' ? '5.99' : '59.99',
        },
        description: `EngineerMate Mate+ Subscription (${plan})`,
      },
    ],
  });

  try {
    const order = await client().execute(request);
    return { orderId: order.result.id };
  } catch (error) {
    console.error('Error creating PayPal order:', error);
    throw new Error('Could not create PayPal order.');
  }
}

export async function capturePayPalOrder(orderId: string) {
    const request = new paypal.orders.OrdersCaptureRequest(orderId);
    // @ts-ignore
    request.requestBody({});
  
    try {
      const capture = await client().execute(request);
      return { captureData: capture.result };
    } catch (error) {
      console.error('Error capturing PayPal order:', error);
      throw new Error('Could not capture PayPal order.');
    }
  }
