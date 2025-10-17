
import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';
import { DocumentReference } from 'firebase-admin/firestore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

/**
 * Retrieves a user's Stripe customer ID from Firestore, or creates a new one if it doesn't exist.
 * @param userId The Firebase UID of the user.
 * @param email The user's email address.
 * @param userRef The Firestore document reference for the user.
 * @returns The Stripe Customer ID.
 */
async function getOrCreateStripeCustomer(userId: string, email: string, userRef: DocumentReference): Promise<string> {
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
        throw new Error('User not found in database.');
    }

    const userData = userDoc.data();
    if (userData?.stripeCustomerId) {
        return userData.stripeCustomerId;
    }

    // Create a new Stripe customer
    const customer = await stripe.customers.create({
        email: email,
        metadata: { firebaseUID: userId },
    });

    // Save the new customer ID to the user's profile in Firestore.
    await userRef.update({ stripeCustomerId: customer.id });

    return customer.id;
}


export async function POST(req: NextRequest) {
  try {
    const { priceId, userId, userEmail } = await req.json();

    if (!userId || !priceId || !userEmail) {
      return NextResponse.json({ error: 'Missing required parameters: userId, priceId, userEmail' }, { status: 400 });
    }
    
    const userRef = adminDb.collection('users').doc(userId);
    const customerId = await getOrCreateStripeCustomer(userId, userEmail, userRef);
    
    const successUrl = 'https://engineermate.vercel.app/profile?session_id={CHECKOUT_SESSION_ID}';
    const cancelUrl = 'https://engineermate.vercel.app/subscription';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        firebaseUID: userId,
      }
    });

    return NextResponse.json({ sessionId: session.id });

  } catch (err: any) {
    console.error('Error creating checkout session:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
