
import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';
import { headers } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
    const userId = session.metadata?.firebaseUID;
    const stripeSubscriptionId = session.subscription;
    const stripeCustomerId = session.customer;

    if (!userId || typeof stripeSubscriptionId !== 'string' || typeof stripeCustomerId !== 'string') {
        console.error('Webhook Error: Missing firebaseUID, subscription ID, or customer ID in session metadata.');
        return;
    }
    
    try {
        const subscription = await stripe.subscriptions.retrieve(stripeSubscriptionId);

        const userRef = adminDb.collection('users').doc(userId);
        const subscriptionRef = adminDb.collection('subscriptions').doc();

        // Update user's role to mate+
        await userRef.update({ roleId: 'mate+' });

        // Create a new subscription document in Firestore
        await subscriptionRef.set({
            id: subscription.id,
            userId: userId,
            planId: subscription.items.data[0].price.id,
            status: subscription.status,
            startDate: new Date(subscription.current_period_start * 1000),
            endDate: new Date(subscription.current_period_end * 1000),
            stripeCustomerId: stripeCustomerId,
        });

        // Optionally, create a payment record
        if (session.payment_intent && typeof session.payment_intent === 'string') {
          const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent);
          const paymentRef = adminDb.collection('payments').doc();
          await paymentRef.set({
            id: paymentIntent.id,
            userId: userId,
            subscriptionId: subscription.id,
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            createdDate: new Date(paymentIntent.created * 1000),
            gateway: 'stripe',
          })
        }

        console.log(`Successfully processed subscription for user ${userId}`);

    } catch (error) {
        console.error(`Error processing subscription for user ${userId}:`, error);
    }
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const sig = headers().get('Stripe-Signature') as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as Stripe.Checkout.Session;
      await handleCheckoutSessionCompleted(session);
      break;
    // Add other event types to handle here (e.g., invoice.payment_succeeded, customer.subscription.deleted)
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
