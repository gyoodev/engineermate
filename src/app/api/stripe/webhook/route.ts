
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { adminDb } from '@/firebase/admin';

// Initialize Stripe with the secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

// The signing secret for webhook verification
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

// This function handles creating the initial subscription and payment records in Firestore
const handleCheckoutSessionCompleted = async (session: Stripe.Checkout.Session) => {
    const userId = session.client_reference_id;
    if (!userId) {
        console.error(`Webhook Error: Missing client_reference_id on checkout session: ${session.id}`);
        return;
    }

    if (session.mode !== 'subscription' || !session.subscription) {
        console.log(`Webhook Info: Skipping non-subscription checkout session: ${session.id}`);
        return;
    }
    
    const subscriptionId = session.subscription.toString();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    
    const paymentIntentId = session.payment_intent?.toString();
    if (!paymentIntentId) {
        console.error(`Webhook Error: Missing payment_intent on checkout session: ${session.id}`);
        return;
    }

    const batch = adminDb.batch();

    // 1. Create Subscription Record
    const subscriptionRef = adminDb.collection('subscriptions').doc(subscription.id);
    batch.set(subscriptionRef, {
        id: subscription.id,
        userId: userId,
        planId: subscription.items.data[0]?.price.lookup_key ?? 'mateplus',
        status: subscription.status,
        startDate: new Date(subscription.current_period_start * 1000),
        endDate: new Date(subscription.current_period_end * 1000),
    }, { merge: true });

    // 2. Create Payment Record
    const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
    batch.set(paymentRef, {
        id: paymentIntentId,
        userId: userId,
        subscriptionId: subscription.id,
        amount: session.amount_total,
        currency: session.currency,
        status: 'succeeded',
        gateway: 'stripe',
        createdDate: new Date(session.created * 1000),
    }, { merge: true });

    // 3. Update User Role
    const userRef = adminDb.collection('users').doc(userId);
    batch.update(userRef, { roleId: 'mate+' });

    await batch.commit();
    console.log(`Successfully handled checkout for user ${userId}, subscription ${subscription.id}`);
};

// This function handles subsequent successful payments (renewals)
const handleInvoicePaid = async (invoice: Stripe.Invoice) => {
    if (typeof invoice.subscription !== 'string') {
        console.error('Webhook Error: Invoice subscription ID is not a string.');
        return;
    }
    
    const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
    const userId = subscription.metadata.userId || invoice.customer_email; // Fallback to email if needed
    
    if (!userId) {
        console.error(`Webhook Error: Could not determine user for invoice: ${invoice.id}`);
        return;
    }

    // Update subscription period
    const subscriptionRef = adminDb.collection('subscriptions').doc(subscription.id);
    await subscriptionRef.set({
        status: subscription.status,
        startDate: new Date(subscription.current_period_start * 1000),
        endDate: new Date(subscription.current_period_end * 1000),
    }, { merge: true });

    // Record the payment
    const paymentIntentId = typeof invoice.payment_intent === 'string' ? invoice.payment_intent : invoice.payment_intent?.id;
    if (paymentIntentId) {
        const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
        await paymentRef.set({
            id: paymentIntentId,
            userId: userId,
            subscriptionId: invoice.subscription,
            amount: invoice.amount_paid,
            currency: invoice.currency,
            status: 'succeeded',
            gateway: 'stripe',
            createdDate: new Date(invoice.created * 1000),
        }, { merge: true });
    }
};

// This function handles subscription cancellations or other status changes
const handleSubscriptionChange = async (subscription: Stripe.Subscription) => {
    const subscriptionRef = adminDb.collection('subscriptions').doc(subscription.id);
    
    const subDoc = await subscriptionRef.get();
    if (!subDoc.exists) {
        console.warn(`Webhook Warning: Received update for non-existent subscription: ${subscription.id}`);
        return;
    }
    const userId = subDoc.data()?.userId;
    
    if (!userId) {
        console.error(`Webhook Error: Missing userId for subscription ID: ${subscription.id}`);
        return;
    }

    await subscriptionRef.update({
        status: subscription.status,
        endDate: new Date(subscription.current_period_end * 1000),
    });

    if (subscription.status !== 'active') {
        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();
        if (userDoc.exists && userDoc.data()?.roleId === 'mate+') {
             await userRef.update({ roleId: 'user' });
        }
    }
};


export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = headers().get('Stripe-Signature');

  if (!signature) {
    return NextResponse.json({ error: 'No signature provided' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Webhook signature verification failed: ${errorMessage}`);
    return NextResponse.json({ error: `Webhook Error: ${errorMessage}` }, { status: 400 });
  }
  
  try {
    switch (event.type) {
        case 'checkout.session.completed':
            await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
            break;
        case 'invoice.payment_succeeded':
            await handleInvoicePaid(event.data.object as Stripe.Invoice);
            break;
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
            await handleSubscriptionChange(event.data.object as Stripe.Subscription);
            break;
        default:
            // console.log(`Unhandled event type: ${event.type}`);
    }
  } catch(error) {
      const err = error as Error;
      console.error('Webhook handler failed with error:', err.message);
      return NextResponse.json({ error: `Webhook handler failed: ${err.message}` }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
