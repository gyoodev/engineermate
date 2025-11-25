'use server';

import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { adminDb } from '@/firebase/admin';
import { buffer } from 'micro';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id || session.metadata?.userId;
  const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;

  if (!userId) {
    console.error(`Webhook Error: Missing userId in metadata/client_reference_id for session: ${session.id}`);
    throw new Error('Webhook Error: Missing userId in session data.');
  }

  if (!paymentIntentId) {
      console.error(`Webhook Error: Missing payment_intent on checkout session: ${session.id}`);
      throw new Error(`Webhook Error: Missing payment_intent on session ${session.id}`);
  }
  
  const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
  
  // Use a transaction to prevent duplicate processing
  await adminDb.runTransaction(async (transaction) => {
    const paymentDoc = await transaction.get(paymentRef);
    if (paymentDoc.exists) {
        console.log(`Webhook Warning: Payment ${paymentIntentId} has already been processed.`);
        return; // Exit transaction if already processed
    }

    // 1. Update the user's role and set their subscription expiration date.
    const userRef = adminDb.collection('users').doc(userId);
    const subscriptionEndDate = new Date();
    subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);

    transaction.update(userRef, {
      roleId: 'mate+',
      subscriptionEndDate: subscriptionEndDate,
    });

    // 2. Create a new document in the 'payments' collection.
    transaction.set(paymentRef, {
      id: paymentIntentId,
      userId: userId,
      email: session.customer_details?.email,
      amount: session.amount_total,
      currency: session.currency,
      status: 'succeeded',
      gateway: 'stripe',
      createdDate: adminDb.Timestamp.fromMillis(session.created * 1000),
      checkoutSessionId: session.id, // Save the checkout session ID for lookups
    });
  });

  console.log(`Successfully processed payment for user ${userId}. Access expires on ${subscriptionEndDate.toISOString()}. Payment ID: ${paymentIntentId}`);
}

export async function POST(req: NextRequest) {
  let buf;
  try {
    buf = await buffer(req as any);
  } catch (error) {
    console.error('Error reading request buffer:', error);
    return NextResponse.json({ error: 'Could not read request body' }, { status: 400 });
  }

  const sig = headers().get('stripe-signature');

  if (!sig || !webhookSecret) {
    console.error('Webhook Error: Missing signature or webhook secret.');
    return NextResponse.json({ error: 'Webhook configuration error: Missing signature or secret.' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Webhook signature verification failed: ${errorMessage}`);
    return NextResponse.json({ error: `Webhook signature verification failed: ${errorMessage}` }, { status: 400 });
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      default:
        // You can log unhandled events if you want, but it's not required.
        // console.log(`Unhandled event type ${event.type}`);
    }
  } catch (error) {
    const err = error as Error;
    console.error('Webhook handler failed with error:', err.message);
    return NextResponse.json({ error: `Webhook handler failed: ${err.message}` }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
