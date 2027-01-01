import { adminDb } from '@/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';
import type { MatePlusPlan } from './mate-plus-plans';
import type { CheckoutSecurity } from './payment-security';

export interface PayPalSystemConfig {
  clientId: string;
  clientSecret: string;
  environment: 'sandbox' | 'live';
  currency: string;
  email?: string;
  webhookId?: string;
}

/**
 * Retrieves the active PayPal configuration:
 * Prioritizes Firestore `app_settings/general` maintained by the Admin Panel,
 * falling back to process environment variables.
 */
export async function getPayPalConfig(): Promise<PayPalSystemConfig> {
  let dbSettings: any = null;
  try {
    const docSnap = await adminDb.collection('app_settings').doc('general').get();
    if (docSnap.exists) {
      dbSettings = docSnap.data();
    }
  } catch (e) {
    console.warn('[PayPal Config]: Could not read settings from Firestore, using environment defaults.', e);
  }

  const clientId =
    dbSettings?.paypalClientId?.trim() ||
    process.env.PAYPAL_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim() ||
    '';

  const clientSecret =
    dbSettings?.paypalClientSecret?.trim() ||
    process.env.PAYPAL_CLIENT_SECRET?.trim() ||
    '';

  const rawEnv = (dbSettings?.paypalEnvironment || process.env.PAYPAL_ENVIRONMENT || 'live').toLowerCase();
  const environment: 'sandbox' | 'live' = rawEnv === 'sandbox' ? 'sandbox' : 'live';

  const currency = (
    dbSettings?.paypalCurrency ||
    process.env.PAYPAL_CURRENCY ||
    'EUR'
  ).trim().toUpperCase();
  const email =
    dbSettings?.paypalEmail?.trim() ||
    process.env.PAYPAL_EMAIL?.trim() ||
    '';
  const webhookId =
    dbSettings?.paypalWebhookId?.trim() ||
    process.env.PAYPAL_WEBHOOK_ID?.trim() ||
    '';

  return {
    clientId,
    clientSecret,
    environment,
    currency,
    email,
    webhookId,
  };
}

export function getPayPalApiBase(environment: 'sandbox' | 'live' = 'live'): string {
  return environment === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
}

export async function getPayPalAccessToken(): Promise<{ token: string; base: string; config: PayPalSystemConfig }> {
  const config = await getPayPalConfig();
  return authenticatePayPal(config);
}

export async function authenticatePayPal(config: PayPalSystemConfig) {
  if (!config.clientId || !config.clientSecret) {
    throw new Error('PayPal Client ID or Secret Key is not configured. Please configure them in Admin Panel Settings -> PayPal Gateway.');
  }

  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const base = getPayPalApiBase(config.environment);

  const response = await fetch(`${base}/v1/oauth2/token`, {
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
    method: 'POST',
    body: 'grant_type=client_credentials',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorDetail = errorText;
    try {
      const parsed = JSON.parse(errorText);
      errorDetail = parsed.error_description || parsed.message || errorText;
    } catch {}
    throw new Error(`PayPal Authentication Error (${response.status}): ${errorDetail}. Please check your Client ID, Secret, and Environment (Sandbox vs Live) in Admin Settings.`);
  }

  const data = await response.json();
  if (!data.access_token) throw new Error('PayPal did not issue an access token.');
  return { token: data.access_token, base, config };
}

export interface CreateOrderParams {
  price: number;
  email?: string;
  userId: string;
  currency?: string;
  plan?: MatePlusPlan;
}

export async function createPayPalOrderOnServer({
  price,
  userId,
  currency,
  plan = 'monthly',
}: CreateOrderParams): Promise<{ orderId: string }> {
  const { token: accessToken, base, config } = await getPayPalAccessToken();

  const formattedPrice = Number(price).toFixed(2);
  const targetCurrency = (currency || config.currency || 'EUR')
    .trim()
    .toUpperCase();

  const payload: any = {
    intent: 'CAPTURE',
    purchase_units: [
      {
        reference_id: 'default',
         description: `TechMate Mate+ Pass (${plan === 'yearly' ? '12 Months' : '1 Month'})`,
        custom_id: userId,
        amount: {
          currency_code: targetCurrency,
          value: formattedPrice,
        },
      },
    ],
    application_context: {
      brand_name: 'TechMate',
      shipping_preference: 'NO_SHIPPING',
      user_action: 'PAY_NOW',
    },
  };

  const response = await fetch(`${base}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok || !data.id) {
    console.error('PayPal Order Creation Failed:', data);
    const detailMsg = data.details?.[0]?.description || data.message || data.error_description || 'PayPal payment gateway rejected order creation.';
    throw new Error(detailMsg);
  }

  return { orderId: data.id };
}

export interface CapturedPaymentResult {
  orderId: string;
  captureId: string;
  status: string;
  userId: string | null;
  email: string | null;
  amount: string;
  currency: string;
  payer: any;
  raw: any;
}

export async function getPayPalOrderOnServer(orderId: string): Promise<CapturedPaymentResult> {
  const { token: accessToken, base } = await getPayPalAccessToken();

  const response = await fetch(`${base}/v2/checkout/orders/${orderId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Failed to retrieve PayPal order details');
  }

  const purchaseUnit = data.purchase_units?.[0];
  const capture = purchaseUnit?.payments?.captures?.[0];

  const captureId = capture?.id || data.id;
  const status = capture?.status || data.status;
  const customIdStr = capture?.custom_id || purchaseUnit?.custom_id;

  let userId: string | null = null;
  let email: string | null = data.payer?.email_address || null;

  if (customIdStr) {
    try {
      const parsed = JSON.parse(customIdStr);
      if (parsed.userId) userId = parsed.userId;
      if (parsed.email) email = parsed.email;
    } catch {
      userId = customIdStr;
    }
  }

  const amount = capture?.amount?.value || purchaseUnit?.amount?.value || '0.00';
  const currency = capture?.amount?.currency_code || purchaseUnit?.amount?.currency_code || 'EUR';

  return {
    orderId: data.id || orderId,
    captureId,
    status,
    userId,
    email,
    amount,
    currency,
    payer: data.payer,
    raw: data,
  };
}

export async function capturePayPalOrderOnServer(orderId: string): Promise<CapturedPaymentResult> {
  const { token: accessToken, base } = await getPayPalAccessToken();

  const response = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    cache: 'no-store',
  });

  const data = await response.json();

  if (!response.ok) {
    // If order was already captured, fallback to retrieving existing order details
    const isAlreadyCaptured =
      data.details?.some((d: any) => d.issue === 'ORDER_ALREADY_CAPTURED') ||
      data.name === 'UNPROCESSABLE_ENTITY';

    if (isAlreadyCaptured) {
      console.log(`Order ${orderId} was already captured in PayPal. Fetching order status...`);
      return await getPayPalOrderOnServer(orderId);
    }

    console.error(`PayPal Capture Failed for Order ${orderId}:`, data);
    const detailMessage = data.details?.[0]?.description || data.message || 'PayPal capture failed';
    throw new Error(detailMessage);
  }

  const purchaseUnit = data.purchase_units?.[0];
  const capture = purchaseUnit?.payments?.captures?.[0];

  const captureId = capture?.id || data.id;
  const status = capture?.status || data.status;
  const customIdStr = capture?.custom_id || purchaseUnit?.custom_id;

  let userId: string | null = null;
  let email: string | null = data.payer?.email_address || null;

  if (customIdStr) {
    try {
      const parsed = JSON.parse(customIdStr);
      if (parsed.userId) userId = parsed.userId;
      if (parsed.email) email = parsed.email;
    } catch {
      userId = customIdStr;
    }
  }

  const amount = capture?.amount?.value || purchaseUnit?.amount?.value || '0.00';
  const currency = capture?.amount?.currency_code || purchaseUnit?.amount?.currency_code || 'EUR';

  return {
    orderId: data.id || orderId,
    captureId,
    status,
    userId,
    email,
    amount,
    currency,
    payer: data.payer,
    raw: data,
  };
}

export interface ActivateMatePlusParams {
  userId: string;
  email?: string | null;
  captureId: string;
  orderId?: string | null;
  amount: string | number | null;
  playReceipt?: { checkoutId: string; product: string; tokenHash: string };
  playCheckoutId?: string;
  currency: string;
  gateway?: string;
  durationMonths?: number;
}

export async function activateUserMatePlus({
  userId,
  email,
  captureId,
  orderId,
  amount,
  currency,
  gateway = 'paypal',
  playReceipt,
  playCheckoutId,
  durationMonths = 1,
}: ActivateMatePlusParams) {
  if (!userId) {
    throw new Error('User ID is required to activate Mate+ plan.');
  }

  const userRef = adminDb.collection('users').doc(userId);
  const paymentRef = adminDb.collection('payments').doc(captureId);

  return await adminDb.runTransaction(async (transaction) => {
    // 1. Check if payment was already recorded
    const paymentDoc = await transaction.get(paymentRef);
    const checkoutId = playReceipt?.checkoutId ?? playCheckoutId ?? orderId;
    const ref = checkoutId ? adminDb.collection('checkout').doc(checkoutId) : null;
    const checkout = ref ? (await transaction.get(ref)).data() : undefined;
    const security: CheckoutSecurity | undefined = checkout?.uid === userId ? checkout.security : undefined;
    if (playReceipt) {
      if (gateway !== 'google-play' || checkout?.gateway !== gateway || checkout.uid !== userId
        || checkout.product !== playReceipt.product || checkout.durationMonths !== durationMonths
        || captureId !== `play-${playReceipt.tokenHash}`) throw new Error('Invalid Play checkout');
      if (checkout.status === 'pending') {
        if (!(checkout.expiresAt?.toMillis() > Date.now()) || paymentDoc.exists)
          throw new Error('Expired or reused checkout');
      } else if (!['granted', 'completed'].includes(checkout.status)
        || checkout.tokenHash !== playReceipt.tokenHash || paymentDoc.data()?.status !== 'succeeded'
        || paymentDoc.data()?.userId !== userId || paymentDoc.data()?.orderId !== orderId) {
        throw new Error('Unconfirmed Play retry');
      }
    }
    if (paymentDoc.exists && paymentDoc.data()?.status === 'succeeded') {
      console.log(`Payment ${captureId} was already processed for user ${userId}. Skipping duplicate transaction.`);
      return { success: true, alreadyProcessed: true, captureId, userId };
    }

    // 2. Fetch current user document
    const userDoc = await transaction.get(userRef);
    if (!userDoc.exists) {
      throw new Error(`User with ID ${userId} does not exist in Firestore.`);
    }

    const userData = userDoc.data();
    const userEmail = email || userData?.email || '';

    // Calculate new subscription end date (extend from existing end date if active, or from now)
    const now = new Date();
    let baseDate = now;

    if (userData?.subscriptionEndDate) {
      const existingEndDate = userData.subscriptionEndDate.toDate
        ? userData.subscriptionEndDate.toDate()
        : new Date(userData.subscriptionEndDate);
      if (existingEndDate > now) {
        baseDate = existingEndDate;
      }
    }

    const subscriptionEndDate = new Date(baseDate);
    subscriptionEndDate.setMonth(subscriptionEndDate.getMonth() + durationMonths);

    // 3. Update user document
    if (security && ref) {
      if (security.expiresAt.toMillis() > Date.now()) {
        transaction.set(adminDb.collection('payment_security').doc(captureId), {
          ...security, userId, gateway, paymentId: captureId,
        });
      }
    }
    if (ref && (security || playReceipt)) {
      transaction.update(ref, {
        ...(security ? { security: FieldValue.delete() } : {}),
        ...(playReceipt ? {
          status: 'granted', tokenHash: playReceipt.tokenHash, grantedAt: FieldValue.serverTimestamp(),
        } : {}),
      });
    }
    const roleId = ['admin','moderator'].includes(userData?.roleId) ? userData?.roleId : 'mate+';
    transaction.set(adminDb.collection('public_profiles').doc(userId),{roleId},{merge:true});
    transaction.update(userRef, {
      roleId,
      isMatePlus: true,
      subscriptionStatus: 'active',
      subscriptionEndDate: subscriptionEndDate,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // 4. Record payment
    if (amount === null && !playReceipt) throw new Error('Missing payment amount');
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount ?? 0;
    const amountInCents = Math.round(numAmount * 100);
    if (!Number.isFinite(numAmount) || amountInCents < 0) {
      throw new Error('The captured PayPal amount is invalid.');
    }

    transaction.set(
      paymentRef,
      {
        id: captureId,
        orderId: orderId || '',
        userId: userId,
        email: userEmail,
        // Keep the primary field human-readable in Firestore (15.00), while
        // retaining cents for exact reporting and backwards-compatible math.
        // Android's signed receipt contains no settlement amount or currency.
        amount: playReceipt ? null : Number(numAmount.toFixed(2)),
        amountCents: playReceipt ? null : amountInCents,
        amountValue: playReceipt ? null : numAmount.toFixed(2),
        currency: playReceipt ? null : (currency || 'eur').toLowerCase(),
        status: 'succeeded',
        gateway: gateway,
        platform: security?.platform ?? (gateway === 'google-play' ? 'android' : null),
        appVersion: security?.appVersion ?? null,
        versionCode: security?.versionCode ?? null,
        productId: gateway === 'google-play' ? checkout?.product ?? null : null,
        plan: durationMonths === 12 ? 'yearly' : durationMonths === 1 ? 'monthly' : null,
        verificationMethod: playReceipt ? 'signed_receipt' : gateway === 'google-play' ? 'publisher_api' : 'paypal_capture',
        durationMonths: durationMonths,
        createdDate: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // 5. Record subscription in subscriptions collection
    const subscriptionRef = adminDb.collection('subscriptions').doc();
    transaction.set(subscriptionRef, {
      userId: userId,
      status: 'active',
      planId: durationMonths === 1 ? 'mate_plus_monthly' : `mate_plus_${durationMonths}m`,
      startDate: FieldValue.serverTimestamp(),
      endDate: subscriptionEndDate,
      createdDate: FieldValue.serverTimestamp(),
      paymentId: captureId,
    });

    console.log(
      `Successfully activated Mate+ for user ${userId}. Capture ID: ${captureId}, expires: ${subscriptionEndDate.toISOString()}`
    );
    return {
      success: true,
      alreadyProcessed: false,
      captureId,
      userId,
      subscriptionEndDate,
    };
  });
}
