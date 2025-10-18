import { NextRequest, NextResponse } from 'next/headers';
import { buffer } from 'micro';
import Stripe from 'stripe';
import { adminDb, adminAuth } from '@/firebase/admin';
import { Timestamp as AdminTimestamp } from 'firebase-admin/firestore';
import { addDays } from 'date-fns';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

async function getSubscriptionPrices() {
    if (!adminDb) {
        console.error("Firebase Admin SDK not initialized for price fetching.");
        return { monthlyPrice: 15, yearlyPrice: 162 };
    }
    try {
        const settingsDoc = await adminDb.collection('settings').doc('websiteSettings').get();
        if (settingsDoc.exists) {
            const monthlyPrice = settingsDoc.data()?.businessPlusMonthlyPrice;
            if (monthlyPrice) {
                return {
                    monthlyPrice: monthlyPrice,
                    yearlyPrice: parseFloat((monthlyPrice * 12 * 0.9).toFixed(2)),
                };
            }
        }
    } catch(e) {
        console.error("Error fetching prices in webhook, using fallbacks:", e);
    }
    return { monthlyPrice: 15, yearlyPrice: 162 };
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  if (!adminDb) throw new Error('Firebase Admin SDK not initialized.');

  const { monthlyPrice, yearlyPrice } = await getSubscriptionPrices();

  const promotionPackages = [
    { id: '7days', name: 'Сребърен план', durationDays: 7, price: 5.00 },
    { id: '30days', name: 'Златен план', durationDays: 30, price: 15.00 },
    { id: '90days', name: 'Диамантен план', durationDays: 90, price: 35.00 },
    { id: 'business_plus_monthly', name: 'Glaura Бизнес+ (месечно)', price: monthlyPrice, durationDays: 30 },
    { id: 'business_plus_yearly', name: 'Glaura Бизнес+ (годишно)', price: yearlyPrice, durationDays: 365 },
  ];

  const { businessId, packageId, userId, ownerName, ownerEmail } = session.metadata || {};
  
  if (!packageId || !userId) {
      console.error('Webhook Error: Missing packageId or userId in session metadata.', session.metadata);
      return;
  }

  const chosenPackage = promotionPackages.find(p => p.id === packageId);
  if (!chosenPackage || !chosenPackage.durationDays || chosenPackage.price === undefined) {
    console.error(`Webhook Error: Invalid packageId "${packageId}" or missing details.`);
    return;
  }
  
  const userRef = adminDb.collection('users').doc(userId);
  const now = new Date();
  
  if (packageId.includes('business_plus')) {
    // Handle Business+ plan payment
    const expiryDate = addDays(now, chosenPackage.durationDays);
    const userUpdatePayload: { role: 'business+', stripeCustomerId?: string, businessPlusExpiresAt: string } = {
        role: 'business+',
        businessPlusExpiresAt: expiryDate.toISOString(),
    };
    if (session.customer && typeof session.customer === 'string') {
        userUpdatePayload.stripeCustomerId = session.customer;
    }
    
    await userRef.set(userUpdatePayload, { merge: true });
    if (adminAuth) {
        await adminAuth.setCustomUserClaims(userId, { role: 'business+' });
    }
    console.log(`Firestore: Successfully set user ${userId} to business+ role with expiry.`);

  } else {
    // Handle one-time salon promotion
    if (!businessId) {
      console.error('Webhook Error: Missing businessId for one-time promotion payment.', session.metadata);
      return;
    }
    const expiryDate = addDays(now, chosenPackage.durationDays);
    const newPromotion = {
      isActive: true,
      packageId: chosenPackage.id,
      packageName: chosenPackage.name,
      purchasedAt: AdminTimestamp.fromDate(now),
      expiresAt: expiryDate.toISOString(),
      paymentMethod: 'stripe',
      transactionId: session.payment_intent as string,
      type: 'one_time',
    };
    
    const salonRef = adminDb.collection('salons').doc(businessId);
    await salonRef.set({ promotion: newPromotion }, { merge: true });
    console.log(`Firestore: Successfully activated one-time promotion for salon ${businessId}`);
  }

  // Universal payment logging
  const salonName = session.metadata?.salonName || 'N/A';

  await adminDb.collection('promotionsPayments').add({
    userId: userId,
    ownerName: ownerName || 'N/A', // Save owner name
    ownerEmail: ownerEmail || 'N/A', // Save owner email
    businessId: businessId || null,
    businessName: salonName,
    promotionId: chosenPackage.id,
    promotionDetails: chosenPackage.name,
    amount: chosenPackage.price,
    currency: 'eur',
    status: 'completed',
    paymentMethod: 'stripe',
    transactionId: session.id,
    createdAt: AdminTimestamp.fromMillis(session.created * 1000),
    type: packageId.includes('business_plus') ? 'subscription_payment' : 'one_time',
  });
  console.log(`Firestore: Successfully logged payment for user ${userId}.`);
}

export async function POST(req: NextRequest) {
  const buf = await req.text();
  const sig = req.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Stripe webhook signature error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        console.log(`✅ Received Stripe event: ${event.type} for session ${session.id}`);
        await handleCheckoutSessionCompleted(session);
        break;
      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
     console.error('Error handling Stripe webhook event:', error);
     return NextResponse.json({ received: true, error: 'Internal server error while handling webhook.' }, { status: 500 });
  }
}