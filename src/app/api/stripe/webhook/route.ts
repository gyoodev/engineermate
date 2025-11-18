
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

const handleSubscriptionChange = async (subscription: Stripe.Subscription) => {
    const userId = subscription.metadata.userId;
    if (!userId) {
        console.error('Webhook Error: Missing userId in subscription metadata');
        return;
    }

    const subscriptionRef = adminDb.collection('subscriptions').doc(subscription.id);
    const subscriptionData = {
        id: subscription.id,
        userId: userId,
        planId: subscription.items.data[0]?.price.lookup_key ?? 'mateplus',
        status: subscription.status,
        startDate: new Date(subscription.current_period_start * 1000),
        endDate: new Date(subscription.current_period_end * 1000),
    };
    await subscriptionRef.set(subscriptionData, { merge: true });

    const userRef = adminDb.collection('users').doc(userId);
    if (subscription.status === 'active') {
        await userRef.update({ roleId: 'mate+' });
    } else {
        // You might want to handle other statuses like 'canceled' or 'past_due'
        // to downgrade the user's role.
        const userDoc = await userRef.get();
        if (userDoc.exists && userDoc.data()?.roleId === 'mate+') {
             await userRef.update({ roleId: 'user' });
        }
    }
};

const handleInvoicePaid = async (invoice: Stripe.Invoice) => {
    // invoice.subscription is either a string ID or a full Subscription object
    if (typeof invoice.subscription !== 'string') {
        console.error('Webhook Error: Invoice subscription ID is not a string.');
        return;
    }

    const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
    const userId = subscription.metadata.userId;

    if (!userId) {
        console.error('Webhook Error: Missing userId in subscription metadata for invoice.');
        return;
    }

    const paymentRef = adminDb.collection('payments').doc(invoice.payment_intent as string);
    const paymentData = {
        id: invoice.payment_intent,
        userId: userId,
        subscriptionId: invoice.subscription,
        amount: invoice.amount_paid, // amount is in the smallest currency unit (e.g., cents)
        currency: invoice.currency,
        status: invoice.status,
        gateway: 'stripe',
        createdDate: new Date(invoice.created * 1000),
    };
    await paymentRef.set(paymentData, { merge: true });

    // Also update the subscription details (like end date)
    await handleSubscriptionChange(subscription);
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
  
  // Handle different event types
  try {
    switch (event.type) {
        case 'checkout.session.completed':
            const session = event.data.object as Stripe.Checkout.Session;
            if (session.mode === 'subscription' && session.subscription) {
                const subscription = await stripe.subscriptions.retrieve(session.subscription.toString());
                await handleSubscriptionChange(subscription);
            }
            break;
        case 'invoice.payment_succeeded':
            const invoice = event.data.object as Stripe.Invoice;
            await handleInvoicePaid(invoice);
            break;
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
            const subscriptionUpdated = event.data.object as Stripe.Subscription;
            await handleSubscriptionChange(subscriptionUpdated);
            break;
        default:
            // console.log(`Unhandled event type: ${event.type}`);
    }
  } catch(error) {
      console.error('Webhook handler failed with error:', error);
      return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }


  return NextResponse.json({ received: true });
}
