
'use server';

import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdminDb, getAdminAuth } from '@/firebase/admin';

export async function createCheckoutSession(plan: 'monthly' | 'yearly', userId: string, token: string) {
    const headersList = headers();
    const origin = headersList.get('origin');
    
    if (!userId || !token) {
        throw new Error('User must be logged in to make a purchase.');
    }

    const adminDb = getAdminDb();
    const adminAuth = getAdminAuth();

    try {
        // Verify the ID token to ensure the user is authenticated.
        const decodedToken = await adminAuth.verifyIdToken(token);
        if (decodedToken.uid !== userId) {
            throw new Error('User token does not match user ID.');
        }

        const userRef = adminDb.collection('users').doc(userId);
        const userDoc = await userRef.get();
        if (!userDoc.exists) {
            throw new Error('User not found in database.');
        }
        const user = userDoc.data();
        let stripeCustomerId = user?.stripeCustomerId;

        // If the user doesn't have a Stripe Customer ID, create one.
        if (!stripeCustomerId) {
            const customer = await stripe.customers.create({
                email: user?.email,
                name: user?.name,
                metadata: {
                    firebaseUID: userId,
                },
            });
            stripeCustomerId = customer.id;
            await userRef.update({ stripeCustomerId });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            customer: stripeCustomerId,
            line_items: [{
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: `EngineerMate Mate+ Subscription (${plan})`,
                        description: `Purchasing ${plan} subscription for plan Mate+ in EngineerMate`,
                    },
                    unit_amount: plan === 'monthly' ? 599 : 5999, // 5.99 EUR for monthly, 59.99 EUR for yearly
                    recurring: {
                        interval: plan === 'monthly' ? 'month' : 'year',
                    },
                },
                quantity: 1,
            }],
            success_url: `${origin}/profile?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/subscription`,
            client_reference_id: userId,
        });

        if (session.url) {
            redirect(session.url);
        } else {
            throw new Error('Could not create Stripe checkout session.');
        }

    } catch (error) {
        console.error('Error creating checkout session:', error);
        throw error instanceof Error ? error : new Error('Could not create Stripe checkout session.');
    }
}
