import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { adminDb, adminAuth } from '@/firebase/admin';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import { addDays } from 'date-fns';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  if (!adminDb) throw new Error('Firebase Admin SDK not initialized.');

  const { userId, interval } = session.metadata || {};
  
  if (!userId || !interval) {
      console.error('Webhook Error: Missing userId or interval in session metadata.', session.metadata);
      return;
  }

  const userRef = adminDb.collection('users').doc(userId);
  const now = new Date();
  
  const durationDays = interval === 'year' ? 365 : 30;
  const expiryDate = addDays(now, durationDays);

  const subscriptionData = {
    userId: userId,
    planId: 'mateplus',
    status: 'active',
    startDate: AdminTimestamp.fromDate(now),
    endDate: AdminTimestamp.fromDate(expiryDate),
    stripeSubscriptionId: session.subscription, // Can be null for one-time payments
    stripeCustomerId: session.customer,
  };

  // 1. Create a new subscription document
  const subscriptionRef = await adminDb.collection('subscriptions').add(subscriptionData);
  console.log(`Firestore: Created subscription ${subscriptionRef.id} for user ${userId}.`);

  // 2. Update the user's role to 'mate+' and set expiry
  const userUpdatePayload: { roleId: 'mate+', stripeCustomerId?: string, matePlusExpiresAt?: AdminTimestamp } = {
      roleId: 'mate+',
  };
  if (session.customer && typeof session.customer === 'string') {
      userUpdatePayload.stripeCustomerId = session.customer;
  }
  userUpdatePayload.matePlusExpiresAt = AdminTimestamp.fromDate(expiryDate);
  
  await userRef.set(userUpdatePayload, { merge: true });
  
  // 3. Set custom claims for Firebase Auth
  try {
    if (adminAuth) {
        await adminAuth.setCustomUserClaims(userId, { roleId: 'mate+' });
    }
    console.log(`Firestore: Successfully set user ${userId} to mate+ role.`);
  } catch (claimError) {
      console.error(`Failed to set custom claims for user ${userId}:`, claimError);
      // Decide if this should be a fatal error for the webhook or just logged.
  }

  // 4. Log the payment in the 'payments' collection
  await adminDb.collection('payments').add({
    userId: userId,
    subscriptionId: subscriptionRef.id,
    amount: session.amount_total, // amount_total is in the smallest currency unit (e.g., cents)
    currency: session.currency,
    status: 'succeeded',
    createdDate: AdminTimestamp.fromMillis(session.created * 1000),
    stripePaymentId: session.payment_intent,
  });
  console.log(`Firestore: Successfully logged payment for user ${userId}.`);
}

export async function POST(req: NextRequest) {
  const buf = await req.text();
  const sig = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Stripe webhook signature error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(`✅ Received Stripe event: ${event.type} for session ${session.id}`);
        await handleCheckoutSessionCompleted(session);
        break;
      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error: any) {
     console.error('Error handling Stripe webhook event:', error);
     return NextResponse.json({ received: true, error: error.message || 'Internal server error while handling webhook.' }, { status: 500 });
  }
}
