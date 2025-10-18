import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { adminDb } from '@/firebase/admin';

export async function POST(req: NextRequest) {
  if (!adminDb) {
    console.error("Stripe API Error: Firebase Admin SDK not initialized.");
    return NextResponse.json({ message: 'Firebase Admin SDK not initialized on the server.' }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch (error) {
    return NextResponse.json({ error: 'Invalid or empty JSON body' }, { status: 400 });
  }
  
  const { packageId, businessId, userId } = body;

  if (!packageId || !userId) {
    return NextResponse.json({ message: 'Необходими са ID на пакет и ID на потребител.' }, { status: 400 });
  }

  // Fetch prices from DB to ensure they are up-to-date
  let finalPrices = { monthly: 15, yearly: 162 };
  try {
      const settingsDoc = await adminDb.collection('settings').doc('websiteSettings').get();
      if (settingsDoc.exists) {
          const monthlyPrice = settingsDoc.data()?.businessPlusMonthlyPrice;
          if (monthlyPrice) {
              finalPrices = {
                  monthly: monthlyPrice,
                  yearly: parseFloat((monthlyPrice * 12 * 0.9).toFixed(2)),
              };
          }
      }
  } catch (error) {
      console.warn("Could not fetch prices from DB, using fallback prices.", error);
  }

  const promotionPackages = [
    { id: '7days', name: 'Сребърен план', durationDays: 7, price: 5.00, type: 'one_time' },
    { id: '30days', name: 'Златен план', durationDays: 30, price: 15.00, type: 'one_time' },
    { id: '90days', name: 'Диамантен план', durationDays: 90, price: 35.00, type: 'one_time' },
    { id: 'business_plus_monthly', name: 'Glaura Бизнес+ (месечно)', price: finalPrices.monthly, type: 'one_time', durationDays: 30 },
    { id: 'business_plus_yearly', name: 'Glaura Бизнес+ (годишно)', price: finalPrices.yearly, type: 'one_time', durationDays: 365 },
  ];
  
  const selectedPackage = promotionPackages.find(p => p.id === packageId);

  if (!selectedPackage || !selectedPackage.price) {
    return NextResponse.json({ message: 'Пакетът не е намерен или няма конфигурирана цена.' }, { status: 404 });
  }
  
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
  
  let success_url = `${appUrl}/business/plus?payment_status=success`;
  let cancel_url = `${appUrl}/business/plus?payment_status=cancelled`;
  let metadata: { [key: string]: string | number | null } = { packageId, userId };
  let line_items: any[] = [];
  
  let stripeCustomerId: string | undefined = undefined;
  let userEmail: string | undefined = undefined;
  let userName: string | undefined = undefined;

  try {
    const userDoc = await adminDb.collection('users').doc(userId).get();
    if (userDoc.exists) {
        const userData = userDoc.data();
        stripeCustomerId = userData?.stripeCustomerId;
        userEmail = userData?.email;
        userName = userData?.name || userData?.displayName;
    }
  } catch (dbError) {
    console.error("Error fetching user from Firestore:", dbError);
  }
  
  let description;
  let productName;

  if (packageId.includes('business_plus')) {
    productName = selectedPackage.name;
    description = `Плащане за ${selectedPackage.name}.`;
    metadata.businessId = 'N/A';
    metadata.salonName = 'N/A (Бизнес+ План)';
    metadata.ownerName = userName || 'N/A';
    metadata.ownerEmail = userEmail || 'N/A';
  } else {
    if (!businessId) {
        return NextResponse.json({ message: 'Необходим е ID на бизнес за промоции на салони.' }, { status: 400 });
    }
    success_url = `${appUrl}/business/promote/${businessId}?payment_status=success&session_id={CHECKOUT_SESSION_ID}`;
    cancel_url = `${appUrl}/business/promote/${businessId}?payment_status=cancelled`;
    metadata.businessId = businessId;

    let salonName = 'Неизвестен салон';
    try {
        const salonDoc = await adminDb.collection('salons').doc(businessId).get();
        if(salonDoc.exists) salonName = salonDoc.data()?.name || salonName;
    } catch (error) {
        console.warn(`Could not fetch salon name for ID ${businessId}:`, error);
    }
    metadata.salonName = salonName;
    metadata.ownerName = userName || 'N/A';
    metadata.ownerEmail = userEmail || 'N/A';
    productName = `${selectedPackage.name} за ${salonName}`;
    description = `Промоция за ${selectedPackage.durationDays} дни за салон "${salonName}" в платформата Glaura.eu.`;
  }
  
  line_items.push({
      price_data: {
        currency: 'eur',
        product_data: {
          name: productName,
          description: description,
          metadata: { platform: 'Glaura.eu', site_link: appUrl }
        },
        unit_amount: Math.round(selectedPackage.price * 100), // Ensure it's an integer
      },
      quantity: 1,
  });


  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items,
      mode: 'payment',
      success_url,
      cancel_url,
      metadata,
      customer: stripeCustomerId,
      customer_email: stripeCustomerId ? undefined : userEmail, // Only set email if not an existing customer
      customer_creation: stripeCustomerId ? undefined : 'if_required',
    });

    return NextResponse.json({ id: session.id });
  } catch (err: any) {
    console.error("Stripe session creation error:", err);
    return NextResponse.json({ message: err.message || 'Failed to create Stripe session.' }, { status: 500 });
  }
}
