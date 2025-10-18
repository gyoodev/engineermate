import Stripe from 'stripe';
import { getFirebaseAdmin } from '@/firebase/admin';
import { DocumentReference } from 'firebase-admin/firestore';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-06-20',
  typescript: true,
});

/**
 * Gets or creates a Stripe customer ID for a given Firebase user.
 *
 * @param userId The Firebase UID of the user.
 * @param email The user's email address.
 * @param userRef A reference to the user's document in Firestore.
 * @returns The Stripe Customer ID.
 */
export const getOrCreateStripeCustomer = async (userId: string, email: string, userRef: DocumentReference): Promise<string | null> => {
  const { adminDb } = getFirebaseAdmin();
  try {
    const userSnapshot = await userRef.get();
    const userData = userSnapshot.data();

    // If the user document exists and has a stripeCustomerId, return it.
    if (userData?.stripeCustomerId) {
      return userData.stripeCustomerId;
    }

    // Otherwise, create a new customer in Stripe.
    const customer = await stripe.customers.create({
      email: email,
      metadata: {
        firebaseUID: userId,
      },
    });

    // Save the new customer ID to the user's document in Firestore.
    await userRef.update({ stripeCustomerId: customer.id });

    return customer.id;
  } catch (error) {
    console.error("Error in getOrCreateStripeCustomer:", error);
    return null;
  }
};
