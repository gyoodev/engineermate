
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

// Handles subscription creation, updates, and cancellations
const handleSubscriptionChange = async (subscription: Stripe.Subscription) => {
    const userId = subscription.metadata.userId;
    if (!userId) {
        console.error(`Webhook Error: Missing userId in subscription metadata for subscription ID: ${subscription.id}`);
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
    // Only grant the role on creation/activation, don't remove it on other changes
    if (subscription.status === 'active') {
        await userRef.update({ roleId: 'mate+' });
    } else {
        // If the subscription is no longer active (e.g., 'canceled', 'past_due'), revert the user's role.
        const userDoc = await userRef.get();
        if (userDoc.exists && userDoc.data()?.roleId === 'mate+') {
             await userRef.update({ roleId: 'user' });
        }
    }
};

// Handles a successful payment for an invoice
const handleInvoicePaid = async (invoice: Stripe.Invoice) => {
    // invoice.subscription is either a string ID or a full Subscription object
    if (typeof invoice.subscription !== 'string') {
        console.error('Webhook Error: Invoice subscription ID is not a string.');
        return;
    }
    
    // We need to fetch the subscription to get the userId from metadata
    const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
    const userId = subscription.metadata.userId;

    if (!userId) {
        console.error(`Webhook Error: Missing userId in subscription metadata for invoice: ${invoice.id}`);
        return;
    }
    
    const paymentIntentId = typeof invoice.payment_intent === 'string' ? invoice.payment_intent : invoice.payment_intent?.id;
    if (!paymentIntentId) {
        console.error(`Webhook Error: Missing payment_intent on invoice: ${invoice.id}`);
        return;
    }

    // Create a record of the payment
    const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
    const paymentData = {
        id: paymentIntentId,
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
                
                const userId = session.client_reference_id;
                if (!userId) {
                    console.error('Webhook Error: Missing client_reference_id on checkout session.');
                    break;
                }

                // Retrieve the full subscription object and add our userId to its metadata
                // This is crucial for linking future webhook events (like renewals) back to our user
                const subscription = await stripe.subscriptions.update(session.subscription.toString(), {
                    metadata: {
                        userId: userId,
                    },
                });

                // Now use the full subscription object to update our database
                await handleSubscriptionChange(subscription);
                
                const paymentIntentId = session.payment_intent?.toString();
                if (paymentIntentId) {
                     const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
                     await paymentRef.set({
                        id: paymentIntentId,
                        userId: userId,
                        subscriptionId: subscription.id,
                        amount: session.amount_total,
                        currency: session.currency,
                        status: 'succeeded',
                        gateway: 'stripe',
                        createdDate: new Date(session.created * 1000),
                    }, { merge: true });
                } else {
                     console.error(`Webhook Warning: No payment_intent_id on checkout session ${session.id}`);
                }
            }
            break;
        case 'invoice.payment_succeeded':
            const invoice = event.data.object as Stripe.Invoice;
             // This handles recurring payments and updates subscription dates
            await handleInvoicePaid(invoice);
            break;
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted':
             // These handle changes like cancellations or upgrades/downgrades
            const subscriptionUpdated = event.data.object as Stripe.Subscription;
            await handleSubscriptionChange(subscriptionUpdated);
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
