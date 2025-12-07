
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

async function handlePaymentSuccess(orderId: string, captureId: string, payerEmail: string, payerId: string, amount: string, currency: string) {
  // This is a simplified example. In production, you would extract the user ID
  // from a custom field passed when creating the order, or find the user by their PayPal email.
  // For this example, we'll assume we can find the user by email.
  
  const usersRef = adminDb.collection('users');
  const userQuery = await usersRef.where('email', '==', payerEmail).limit(1).get();

  if (userQuery.empty) {
      console.error(`Webhook Error: No user found with PayPal email: ${payerEmail}`);
      throw new Error(`Webhook Error: Could not find user for order ${orderId}`);
  }
  
  const userDoc = userQuery.docs[0];
  const userId = userDoc.id;
  const userRef = userDoc.ref;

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
    // NOTE: PayPal amounts are strings, convert to cents for consistency if needed.
    const amountInCents = Math.round(parseFloat(amount) * 100);

    transaction.set(paymentRef, {
      id: captureId,
      orderId: orderId,
      userId: userId,
      email: payerEmail,
      amount: amountInCents,
      currency: currency.toLowerCase(),
      status: 'succeeded',
      gateway: 'paypal',
      createdDate: adminDb.FieldValue.serverTimestamp(),
      payerId: payerId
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
    const captureId = body.resource.purchase_units[0].payments.captures[0].id;
    const payerEmail = body.resource.payer.email_address;
    const payerId = body.resource.payer.payer_id;
    const amount = body.resource.purchase_units[0].amount.value;
    const currency = body.resource.purchase_units[0].amount.currency_code;
    
    try {
        await handlePaymentSuccess(orderId, captureId, payerEmail, payerId, amount, currency);
        return NextResponse.json({ received: true, status: 'processed' });
    } catch(err) {
        const error = err as Error;
        console.error('PayPal webhook handler failed:', error.message);
        return NextResponse.json({ error: `Webhook handler failed: ${error.message}` }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true, status: 'ignored' });
}

    