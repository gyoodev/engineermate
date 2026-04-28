
'use server';

import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/firebase/admin';

async function handlePaymentSuccess(orderId: string, captureId: string, customIdString: string, amount: string, currency: string) {
  let parsedCustomId: { userId: string, email: string };
  
  try {
    // Safely parse the custom_id string
    parsedCustomId = JSON.parse(customIdString);
    if (!parsedCustomId.userId || !parsedCustomId.email) {
      throw new Error("Missing userId or email in custom_id");
    }
  } catch (error) {
    console.error(`Webhook Error: Could not parse custom_id JSON for order ${orderId}. custom_id: ${customIdString}`);
    throw new Error(`Webhook Error: Invalid custom_id format for order ${orderId}`);
  }

  const { userId, email } = parsedCustomId;
  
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
      email: email, // Save the user's email from custom_id
      amount: amountInCents,
      currency: currency.toLowerCase(),
      status: 'succeeded',
      gateway: 'paypal',
      createdDate: adminDb.FieldValue.serverTimestamp(),
    });

    // 3. Create a record in the 'subscriptions' collection
    const subscriptionRef = adminDb.collection('subscriptions').doc(); // Auto-ID
    transaction.set(subscriptionRef, {
      userId: userId,
      status: 'active',
      planId: 'mate_plus_monthly',
      startDate: adminDb.FieldValue.serverTimestamp(),
      endDate: subscriptionEndDate,
      createdDate: adminDb.FieldValue.serverTimestamp(),
      paymentId: captureId
    });
  });

  console.log(`Successfully processed PayPal payment for user ${userId}. Capture ID: ${captureId}`);
}


export async function POST(req: NextRequest) {
  const body = await req.json();
  
  if(body.event_type === 'CHECKOUT.ORDER.APPROVED') {
    const orderId = body.resource.id;
    const purchaseUnit = body.resource.purchase_units[0];
    const captureId = purchaseUnit.payments?.captures?.[0]?.id;
    const customId = purchaseUnit.custom_id;
    const amount = purchaseUnit.amount.value;
    const currency = purchaseUnit.amount.currency_code;
    
    if (!captureId || !customId) {
        console.error(`Webhook Error: Missing captureId or customId for order ${orderId}`);
        return NextResponse.json({ error: "Missing required payment details." }, { status: 400 });
    }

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
