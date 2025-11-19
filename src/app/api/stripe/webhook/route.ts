
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { headers } from 'next/headers';
import { adminDb } from '@/firebase/admin';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

const handleCheckoutSessionCompleted = async (session: Stripe.Checkout.Session) => {
    // The client_reference_id is the user's Firebase UID passed during session creation.
    const userId = session.client_reference_id;
    const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;

    if (!userId) {
        console.error(`Webhook Error: Missing client_reference_id (userId) on checkout session: ${session.id}`);
        // We return a 200 status to Stripe because this is a business logic error on our side,
        // not a fault of the webhook itself. Retrying won't fix it.
        return;
    }
    
    if (!paymentIntentId) {
        console.error(`Webhook Error: Missing payment_intent on checkout session: ${session.id}`);
        return;
    }

    try {
        const batch = adminDb.batch();

        // 1. Update the user's role and set their subscription expiration date.
        const userRef = adminDb.collection('users').doc(userId);
        const subscriptionEndDate = new Date();
        subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + 1); // Add 1 month of access.

        batch.update(userRef, { 
            roleId: 'mate+',
            subscriptionEndDate: subscriptionEndDate,
        });

        // 2. Create a new document in the 'payments' collection using the Payment Intent ID.
        const paymentRef = adminDb.collection('payments').doc(paymentIntentId);
        batch.set(paymentRef, {
            id: paymentIntentId,
            userId: userId,
            email: session.customer_details?.email,
            amount: session.amount_total, // Amount in cents
            currency: session.currency,
            status: 'succeeded',
            gateway: 'stripe',
            createdDate: adminDb.Timestamp.fromMillis(session.created * 1000), // Convert Stripe timestamp to Firestore Timestamp
        });

        // Atomically commit both operations to the database.
        await batch.commit();

        console.log(`Successfully processed one-time payment for user ${userId}. Access expires on ${subscriptionEndDate.toISOString()}`);

    } catch (dbError) {
        console.error(`Database Error for user ${userId} and session ${session.id}:`, dbError);
        // Throw an error to signal Stripe to retry the webhook if this was a transient DB issue.
        throw dbError;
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
        // You can add other event handlers here if needed in the future
        default:
            // console.log(`Unhandled event type: ${event.type}`);
    }
  } catch(error) {
      const err = error as Error;
      console.error('Webhook handler failed with error:', err.message);
      // Return a 500 status to let Stripe know it should retry the event.
      return NextResponse.json({ error: `Webhook handler failed: ${err.message}` }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
