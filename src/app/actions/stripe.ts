
'use server';

import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

// Ensure the admin app is initialized
initializeAdminApp();

const priceIds = {
    monthly: 'price_1PcbGrRpK1A1VjZfW1g7hJ3S', 
    yearly: 'price_1PcbGrRpK1A1VjZfP0y6nB5k'
}

type Plan = 'monthly' | 'yearly';

export async function createCheckoutSession(plan: Plan) {
    const headersList = headers();
    const origin = headersList.get('origin');
    
    // This is a placeholder for getting the current user's ID
    // In a real app, you would get this from your authentication session
    const auth = getAuth();
    const user = auth.currentUser; //This is a placeholder, you should have a proper way to get user server-side

     if (!user) {
        // This should redirect to a login page if the user is not authenticated
        // For simplicity, we're throwing an error here.
        throw new Error('User must be logged in to make a purchase.');
    }

    try {
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price: priceIds[plan],
                quantity: 1,
            }],
            mode: 'subscription',
            success_url: `${origin}/profile?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/subscription`,
            // Pass the user's ID to the checkout session
            client_reference_id: user.uid
        });

        if (session.url) {
            redirect(session.url);
        } else {
            throw new Error('Could not create Stripe checkout session.');
        }

    } catch (error) {
        console.error('Error creating checkout session:', error);
        throw new Error('Could not create Stripe checkout session.');
    }
}
