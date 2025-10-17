
import Stripe from 'stripe';
import { adminDb } from '@/firebase/admin';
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
    await userRef.set({ stripeCustomerId: customer.id }, { merge: true });

    return customer.id;
  } catch (error) {
    console.error("Error in getOrCreateStripeCustomer:", error);
    return null;
  }
};


/**
 * Gets or creates a Stripe Product ID.
 *
 * @param name The name of the product.
 * @param appSettingsRef A reference to the app_settings/general document.
 * @returns The Stripe Product ID.
 */
export const getOrCreateStripeProduct = async (name: string, appSettingsRef: DocumentReference): Promise<string | null> => {
    try {
        const products = await stripe.products.list({
            limit: 1,
            query: `name:'${name}'`
        });

        if (products.data.length > 0) {
            const productId = products.data[0].id;
             await appSettingsRef.update({ stripeProductId: productId });
            return productId;
        }

        const product = await stripe.products.create({ name });
        await appSettingsRef.update({ stripeProductId: product.id });
        return product.id;

    } catch (error) {
        console.error("Error in getOrCreateStripeProduct:", error);
        return null;
    }
}


/**
 * Creates a new Stripe Price object.
 *
 * @param productId The ID of the product this price belongs to.
 * @param amount The price amount in the smallest currency unit (e.g., cents).
 * @param interval The billing interval ('month' or 'year').
 * @returns The Stripe Price ID.
 */
export const createStripePrice = async (productId: string, amount: number, interval: 'month' | 'year'): Promise<string | null> => {
    try {
        const price = await stripe.prices.create({
            product: productId,
            unit_amount: Math.round(amount * 100), // Convert to cents
            currency: 'eur',
            recurring: {
                interval: interval,
            },
        });
        return price.id;
    } catch (error) {
        console.error("Error in createStripePrice:", error);
        return null;
    }
};
