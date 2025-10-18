
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { adminDb, adminAuth } from '@/firebase/admin';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

async function handleSubscriptionEvent(session: Stripe.Checkout.Session, eventType: 'created' | 'updated') {
  const { userId } = session.metadata || {};
  if (!userId) {
    console.error('Webhook Error: Missing userId in session metadata.', session.id);
    return;
  }
  
  const stripeSubscriptionId = session.subscription;
  if (!stripeSubscriptionId || typeof stripeSubscriptionId !== 'string') {
    console.error('Webhook Error: Missing subscription ID in session.', session.id);
    return;
  }

  const subscription = await stripe.subscriptions.retrieve(stripeSubscriptionId);

  const subscriptionData = {
    userId: userId,
    planId: 'mateplus',
    status: subscription.status,
    startDate: AdminTimestamp.fromMillis(subscription.current_period_start * 1000),
    endDate: AdminTimestamp.fromMillis(subscription.current_period_end * 1000),
    stripeSubscriptionId: subscription.id,
    stripeCustomerId: subscription.customer,
  };

  const querySnapshot = await adminDb.collection('subscriptions').where('stripeSubscriptionId', '==', subscription.id).limit(1).get();
  
  let subscriptionRef;
  if (!querySnapshot.empty) {
    subscriptionRef = querySnapshot.docs[0].ref;
    await subscriptionRef.update(subscriptionData);
    console.log(`Firestore: Updated subscription ${subscriptionRef.id} for user ${userId}.`);
  } else {
    subscriptionRef = await adminDb.collection('subscriptions').add(subscriptionData);
    console.log(`Firestore: Created subscription ${subscriptionRef.id} for user ${userId}.`);
  }
  
  const userRef = adminDb.collection('users').doc(userId);
  const userUpdatePayload: { roleId: 'mate+' | 'user', stripeCustomerId?: string } = {
    roleId: (subscription.status === 'active' || subscription.status === 'trialing') ? 'mate+' : 'user',
  };

  if (subscription.customer && typeof subscription.customer === 'string') {
    userUpdatePayload.stripeCustomerId = subscription.customer;
  }

  await userRef.set(userUpdatePayload, { merge: true });

  try {
    await adminAuth.setCustomUserClaims(userId, { roleId: userUpdatePayload.roleId });
    console.log(`Firebase Auth: Successfully set custom claims for user ${userId} to ${userUpdatePayload.roleId} role.`);
  } catch (claimError) {
    console.error(`Failed to set custom claims for user ${userId}:`, claimError);
  }
  
  if (eventType === 'created') {
    await adminDb.collection('payments').add({
      userId: userId,
      subscriptionId: subscriptionRef.id,
      amount: session.amount_total, // Amount from the checkout session
      currency: session.currency,
      status: 'succeeded',
      createdDate: AdminTimestamp.fromMillis(session.created * 1000),
      stripePaymentId: session.payment_intent,
    });
    console.log(`Firestore: Successfully logged initial payment for user ${userId}.`);
  }
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const stripeSubscriptionId = invoice.subscription;
  if (!stripeSubscriptionId || typeof stripeSubscriptionId !== 'string') return;

  const querySnapshot = await adminDb.collection('subscriptions').where('stripeSubscriptionId', '==', stripeSubscriptionId).limit(1).get();
  if (querySnapshot.empty) {
    console.log(`No subscription found for stripeSubscriptionId: ${stripeSubscriptionId}`);
    return;
  }
  const subscriptionDoc = querySnapshot.docs[0];
  const subscriptionData = subscriptionDoc.data();

  // Create a new payment record for the renewal
  await adminDb.collection('payments').add({
    userId: subscriptionData.userId,
    subscriptionId: subscriptionDoc.id,
    amount: invoice.amount_paid,
    currency: invoice.currency,
    status: 'succeeded',
    createdDate: AdminTimestamp.fromMillis(invoice.created * 1000),
    stripePaymentId: invoice.payment_intent,
  });

  console.log(`Firestore: Successfully logged renewal payment for subscription ${subscriptionDoc.id}.`);
}


export async function POST(req: NextRequest) {
  let buf;
  try {
    buf = await req.text();
  } catch (error) {
    console.error('Error reading request body:', error);
    return NextResponse.json({ error: 'Could not read request body.' }, { status: 400 });
  }

  const sig = req.headers.get('stripe-signature')!;

  if (!sig) {
    return NextResponse.json({ error: 'Missing Stripe signature.' }, { status: 400 });
  }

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
        await handleSubscriptionEvent(session, 'created');
        break;
      case 'customer.subscription.updated':
        const updatedSubscription = event.data.object as Stripe.Subscription;
        console.log(`✅ Received Stripe event: ${event.type} for subscription ${updatedSubscription.id}`);
        // We can simulate a checkout session to reuse the logic
        const checkoutSessionForUpdate = {
          id: `simulated_${updatedSubscription.id}`,
          metadata: { userId: updatedSubscription.metadata.firebaseUID },
          subscription: updatedSubscription.id,
          customer: updatedSubscription.customer,
          amount_total: null,
          currency: null,
          created: updatedSubscription.created,
          payment_intent: null
        } as unknown as Stripe.Checkout.Session;
        await handleSubscriptionEvent(checkoutSessionForUpdate, 'updated');
        break;
      case 'invoice.payment_succeeded':
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.billing_reason === 'subscription_cycle') {
          console.log(`✅ Received Stripe event: ${event.type} for subscription renewal ${invoice.subscription}`);
          await handleInvoicePaid(invoice);
        }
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
