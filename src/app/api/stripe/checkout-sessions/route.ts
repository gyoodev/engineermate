
import { NextRequest, NextResponse } from 'next/headers';
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

export async function POST(req: NextRequest) {
  try {
    const { priceId, userId, userEmail } = await req.json();

    if (!userId || !priceId || !userEmail) {
      return NextResponse.json({ error: 'Missing required parameters: userId, priceId, userEmail' }, { status: 400 });
    }

    const userRef = adminDb.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
        return NextResponse.json({ error: 'User not found in database.' }, { status: 404 });
    }

    let customerId = userDoc.data()?.stripeCustomerId;

    // If the user doesn't have a Stripe Customer ID, create one.
    if (!customerId) {
        const customer = await stripe.customers.create({
            email: userEmail,
            metadata: { firebaseUID: userId },
        });
        customerId = customer.id;
        // Save the new customer ID to the user's profile in Firestore.
        await userRef.update({ stripeCustomerId: customerId });
    }
    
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
