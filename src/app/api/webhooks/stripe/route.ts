
import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { getAdminAuth, getAdminFirestore } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  const payload = await req.text();
  const signature = req.headers.get('stripe-signature');

  // Initialize Firebase Admin SDK services
  const auth = getAdminAuth();
  const firestore = getAdminFirestore();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature!,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err: any) {
    console.error(`Webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as Stripe.Checkout.Session;
      
      const userId = session.client_reference_id;
      const subscriptionId = session.subscription;

      if (!userId || !subscriptionId) {
        console.error('Missing userId or subscriptionId in checkout session');
        return NextResponse.json({ error: 'Missing user or subscription ID' }, { status: 400 });
      }

      try {
        // Update user's role to 'mate+' in Firestore
        await firestore.collection('users').doc(userId).update({
          roleId: 'mate+'
        });

        // Set custom claim in Firebase Auth
        await auth.setCustomUserClaims(userId, { role: 'mate+' });

        // Optionally, create a subscription record in Firestore
        if (typeof subscriptionId === 'string') {
            const subscriptionData = await stripe.subscriptions.retrieve(subscriptionId);
            await firestore.collection('subscriptions').doc(subscriptionId).set({
                userId: userId,
                planId: subscriptionData.items.data[0]?.price.id,
                status: subscriptionData.status,
                startDate: new Date(subscriptionData.current_period_start * 1000),
                endDate: new Date(subscriptionData.current_period_end * 1000),
            });
        }
        
      } catch (error) {
        console.error('Error handling checkout.session.completed:', error);
        return NextResponse.json({ error: 'Internal server error while updating user' }, { status: 500 });
      }
      break;

    case 'customer.subscription.deleted':
    case 'customer.subscription.updated':
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        try {
            // Find user by Stripe customer ID
            const usersRef = firestore.collection('users');
            const snapshot = await usersRef.where('stripeCustomerId', '==', customerId).get();

            if (snapshot.empty) {
                console.warn(`No user found for Stripe customer ID: ${customerId}`);
                return NextResponse.json({ status: 200 });
            }

            const userIdForSub = snapshot.docs[0].id;
            
            if (subscription.status !== 'active') {
                 await firestore.collection('users').doc(userIdForSub).update({
                    roleId: 'user'
                });
                await auth.setCustomUserClaims(userIdForSub, { role: 'user' });
            }

            // Update subscription record in Firestore
             await firestore.collection('subscriptions').doc(subscription.id).update({
                status: subscription.status,
                endDate: new Date(subscription.current_period_end * 1000),
            });


        } catch(error) {
             console.error('Error handling subscription update/delete:', error);
             return NextResponse.json({ error: 'Internal server error while updating subscription' }, { status: 500 });
        }
        break;
    
    case 'invoice.payment_succeeded':
      const paymentSucceeded = event.data.object as Stripe.Invoice;
      if (paymentSucceeded.customer && paymentSucceeded.subscription) {
          const customerId = paymentSucceeded.customer as string;
          const usersRef = firestore.collection('users');
          const snapshot = await usersRef.where('stripeCustomerId', '==', customerId).get();

          if (!snapshot.empty) {
              const userIdForPayment = snapshot.docs[0].id;
              await firestore.collection('payments').add({
                  userId: userIdForPayment,
                  subscriptionId: paymentSucceeded.subscription,
                  amount: paymentSucceeded.amount_paid, // amount in cents
                  currency: paymentSucceeded.currency,
                  status: 'succeeded',
                  createdDate: new Date(paymentSucceeded.created * 1000),
              });
          }
      }
      break;

    case 'invoice.payment_failed':
      const paymentFailed = event.data.object as Stripe.Invoice;
       if (paymentFailed.customer && paymentFailed.subscription) {
          const customerId = paymentFailed.customer as string;
          const usersRef = firestore.collection('users');
          const snapshot = await usersRef.where('stripeCustomerId', '==', customerId).get();
          
          if (!snapshot.empty) {
              const userIdForPayment = snapshot.docs[0].id;
              await firestore.collection('payments').add({
                  userId: userIdForPayment,
                  subscriptionId: paymentFailed.subscription,
                  amount: paymentFailed.amount_due,
                  currency: paymentFailed.currency,
                  status: 'failed',
                  createdDate: new Date(paymentFailed.created * 1000),
              });
          }
       }
       break;

    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  return NextResponse.json({ status: 200 });
}
