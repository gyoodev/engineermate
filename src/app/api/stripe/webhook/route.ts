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
  
  // Handle the checkout.session.completed event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    // The user's ID and subscription details should be in the metadata
    const userId = session.client_reference_id;
    const stripeSubscriptionId = session.subscription;

    if (!userId || !stripeSubscriptionId) {
      console.error('Webhook Error: Missing userId or subscriptionId in session');
      return NextResponse.json({ error: 'Missing metadata in session' }, { status: 400 });
    }
    
    try {
      // 1. Update the user's role in Firestore
      const userRef = adminDb.collection('users').doc(userId);
      await userRef.update({ roleId: 'mate+' });

      // 2. Create a new subscription record in the 'subscriptions' collection
      const subscriptionRef = adminDb.collection('subscriptions').doc(stripeSubscriptionId.toString());
      
      // Fetch subscription details from Stripe to get start/end dates
      const subscription = await stripe.subscriptions.retrieve(stripeSubscriptionId.toString());
      
      await subscriptionRef.set({
        userId: userId,
        planId: 'mateplus', // Or retrieve from your product metadata
        status: subscription.status,
        startDate: new Date(subscription.current_period_start * 1000),
        endDate: new Date(subscription.current_period_end * 1000),
        id: stripeSubscriptionId,
      });

      console.log(`Successfully upgraded user ${userId} to Mate+`);
    } catch (error) {
      console.error('Webhook Error: Firestore update failed', error);
      return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true });
}
