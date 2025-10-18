
import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';
import { headers } from 'next/headers';
import { stripe } from '@/lib/stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
    const userId = session.metadata?.firebaseUID;
    const planInterval = session.metadata?.planInterval as 'month' | 'year' | undefined;
    const stripeCustomerId = typeof session.customer === 'string' ? session.customer : session.customer?.id;

    if (!userId || !planInterval || !stripeCustomerId) {
        console.error('Webhook Error: Missing firebaseUID, planInterval, or customer ID in session metadata.', { metadata: session.metadata });
        return;
    }
    
    try {
        const userRef = adminDb.collection('users').doc(userId);
        const subscriptionRef = adminDb.collection('subscriptions').doc(); // Auto-generate ID for the subscription

        const startDate = new Date();
        const endDate = new Date(startDate);
        if (planInterval === 'month') {
            endDate.setMonth(endDate.getMonth() + 1);
        } else if (planInterval === 'year') {
            endDate.setFullYear(endDate.getFullYear() + 1);
        }

        // Update user's role to mate+
        await userRef.update({ roleId: 'mate+' });

        // Get the payment intent ID, whether it's a string or an object
        const paymentIntentId = typeof session.payment_intent === 'string' 
            ? session.payment_intent 
            : session.payment_intent?.id;
        
        if (!paymentIntentId) {
            throw new Error('Could not extract payment_intent ID from session.');
        }

        // Create a new subscription document in Firestore
        await subscriptionRef.set({
            id: subscriptionRef.id,
            userId: userId,
            planId: `mateplus-${planInterval}`,
            status: 'active',
            startDate: startDate,
            endDate: endDate,
            stripeCustomerId: stripeCustomerId,
            stripePaymentIntentId: paymentIntentId,
        });

        // Optionally, create a payment record
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        const paymentRef = adminDb.collection('payments').doc(paymentIntent.id);
        await paymentRef.set({
          id: paymentIntent.id,
          userId: userId,
          subscriptionId: subscriptionRef.id,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency,
          status: paymentIntent.status,
          createdDate: new Date(paymentIntent.created * 1000),
          gateway: 'stripe',
        })

        console.log(`Successfully processed one-time payment and created subscription for user ${userId}`);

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
    case 'checkout.session.expired':
      const expiredSession = event.data.object as Stripe.Checkout.Session;
      console.log(`Checkout session expired for user: ${expiredSession.metadata?.firebaseUID}`);
      // No action needed, but we acknowledge the event.
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return NextResponse.json({ received: true });
}
