
'use server';

import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';
const paypal = require('@paypal/paypal-server-sdk');

function getPayPalClient() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PayPal client ID or secret is not configured.');
  }
  
  const environment = new paypal.core.LiveEnvironment(clientId, clientSecret);
  return new paypal.core.PayPalHttpClient(environment);
}

async function handlePaymentSuccess(orderId: string, captureId: string, customId: string, amount: string, currency: string) {
  let userId, userEmail;
  
  try {
    const customData = JSON.parse(customId);
    userId = customData.userId;
    userEmail = customData.email;
  } catch (error) {
    console.error(`Webhook Error: Could not parse custom_id JSON for order ${orderId}. custom_id: ${customId}`);
    throw new Error(`Webhook Error: Invalid custom_id for order ${orderId}`);
  }

  if (!userId) {
      console.error(`Webhook Error: No userId found in custom_id for order: ${orderId}`);
      throw new Error(`Webhook Error: Could not find user for order ${orderId}`);
  }
  
  const userRef = adminDb.collection('users').doc(userId);
  const paymentRef = adminDb.collection('payments').doc(captureId);
  
  // Use a transaction to prevent duplicate processing
  await adminDb.runTransaction(async (transaction) => {
    const paymentDoc = await transaction.get(paymentRef);
    if (paymentDoc.exists) {
        console.log(`Webhook Warning: Payment ${captureId} has already been processed.`);
        return; // Exit transaction if already processed
    }

    // 1. Update the user's role and set their subscription expiration date.
    const subscriptionEndDate = new Date();
    subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);

    transaction.update(userRef, {
      roleId: 'mate+',
      subscriptionEndDate: subscriptionEndDate,
    });

    // 2. Create a new document in the 'payments' collection.
    const amountInCents = Math.round(parseFloat(amount) * 100);

    transaction.set(paymentRef, {
      id: captureId,
      orderId: orderId,
      userId: userId,
      email: userEmail,
      amount: amountInCents,
      currency: currency.toLowerCase(),
      status: 'succeeded',
      gateway: 'paypal',
      createdDate: adminDb.FieldValue.serverTimestamp(),
    });
  });

  const subscriptionEndDate = new Date();
  subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);
  console.log(`Successfully processed PayPal payment for user ${userId}. Access expires on ${subscriptionEndDate.toISOString()}. Capture ID: ${captureId}`);
}


export async function POST(req: NextRequest) {
  const body = await req.json();
  
  if(body.event_type === 'CHECKOUT.ORDER.APPROVED') {
    const orderId = body.resource.id;
    const purchaseUnit = body.resource.purchase_units[0];
    const captureId = purchaseUnit.payments.captures[0].id;
    const customId = purchaseUnit.custom_id;
    const amount = purchaseUnit.amount.value;
    const currency = purchaseUnit.amount.currency_code;
    
    try {
        await handlePaymentSuccess(orderId, captureId, customId, amount, currency);
        return NextResponse.json({ received: true, status: 'processed' });
    } catch(err) {
        const error = err as Error;
        console.error('PayPal webhook handler failed:', error.message);
        return NextResponse.json({ error: `Webhook handler failed: ${error.message}` }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true, status: 'ignored' });
}
