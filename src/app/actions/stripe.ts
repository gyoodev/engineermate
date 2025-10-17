
'use server';

import { stripe } from '@/lib/stripe';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from 'firebase-admin/auth';
import { initializeAdminApp } from '@/firebase/admin';

// This is a placeholder for getting the current user's ID
// In a real app, you would get this from your authentication session.
// As we can't get the user on the server-side in the client session,
// we will have to rethink how to get the user ID.
// For now, let's assume it's passed into the function.
export async function createCheckoutSession(plan: 'monthly' | 'yearly', userId: string) {
    const headersList = headers();
    const origin = headersList.get('origin');
    
    const priceIds = {
        monthly: 'price_1PcbGrRpK1A1VjZfW1g7hJ3S', 
        yearly: 'price_1PcbGrRpK1A1VjZfP0y6nB5k'
    }

    if (!userId) {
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
            client_reference_id: userId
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
