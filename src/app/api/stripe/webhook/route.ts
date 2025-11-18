
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { adminDb } from '@/firebase/admin';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

const handleCheckoutSessionCompleted = async (session: Stripe.Checkout.Session) => {
    
    const paymentIntentId = session.payment_intent?.toString();
    if (!paymentIntentId) {
        console.error(`Webhook Error: Missing payment_intent on checkout session: ${session.id}`);
        return;
    }
    
    // Retrieve the full PaymentIntent to get metadata
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const userId = paymentIntent.metadata.userId;

    if (!userId) {
        console.error(`Webhook Error: Missing userId in PaymentIntent metadata for session: ${session.id}`);
        return;
    }

    // All database operations will be done in a single atomic batch
    const batch = adminDb.batch();

    // 1. Update User Role and set subscription end date
    const userRef = adminDb.collection('users').doc(userId);
    const subscriptionEndDate = new Date();
    subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1);
    
    batch.update(userRef, { 
        roleId: 'mate+',
        subscriptionEndDate: subscriptionEndDate,
    });

    // 2. Create Payment Record using the Payment Intent ID
    const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
    batch.set(paymentRef, {
        id: paymentIntentId,
        userId: userId,
        email: session.customer_details?.email,
        amount: session.amount_total,
        currency: session.currency,
        status: 'succeeded',
        gateway: 'stripe',
        createdDate: new Date(session.created * 1000),
    });

    // Commit all changes to the database at once
    await batch.commit();
    console.log(`Successfully processed one-time payment for user ${userId}. Access expires on ${subscriptionEndDate.toISOString()}`);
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
        // You can add other event handlers here if needed in the future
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
