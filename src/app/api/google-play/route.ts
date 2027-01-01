import { randomBytes } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { checkoutUser } from '@/lib/checkout-user';
import { consumeQuota } from '@/lib/request-user';
import { adminDb } from '@/firebase/admin';
import {
  playAccount,
  playCheckoutIdPattern,
  playCheckoutTtlMs,
  playPackage,
  playProduct,
  playYearProduct,
  playProducts,
  type PlayCheckout,
  type PlayProduct,
  redeemPlayPass,
} from '@/lib/google-play';
import { activateUserMatePlus } from '@/lib/paypal';
import { licensingKey, readPlayReceipt } from '@/lib/play-receipt';
import { checkoutSecurity, paymentEvent } from '@/lib/payment-security';

const root = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${playPackage}`;

export const dynamic = 'force-dynamic';
export function GET() {
  const key = licensingKey();
  return Response.json({ key: key?.export({ format: 'der', type: 'spki' }).toString('base64') ?? null },
    { headers: { 'Cache-Control': 'no-store' } });
}

// Compatibility for installed builds that only deliver a purchase token.
async function publisherClient() {
  const credentials = JSON.parse(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON || '{}');
  if (credentials.type !== 'service_account' || !credentials.client_email
    || typeof credentials.private_key !== 'string') throw new Error('Invalid credentials');
  credentials.private_key = credentials.private_key.replace(/\\n/g, '\n');
  return new GoogleAuth({
    credentials, scopes: ['https://www.googleapis.com/auth/androidpublisher'],
  }).getClient();
}

export async function POST(request: Request) {
  const user = await checkoutUser(request);
  if (user instanceof Response) return user;
  const body = await request.json().catch(() => null);
  if (body?.product !== playProduct && body?.product !== playYearProduct)
    return Response.json({ success: false }, { status: 400 });
  const product: PlayProduct = body.product;
  const action = body?.action;
  const token = body?.token;
  const checkoutId = body?.checkoutId;
  const local = body.localBilling === true;
  if ((action !== 'prepare' && action !== 'verify' && action !== 'receipt')
    || (action === 'receipt' && (typeof checkoutId !== 'string' || !playCheckoutIdPattern.test(checkoutId)))
    || (action === 'verify' && (typeof token !== 'string'
      || !/^[a-zA-Z0-9._~+=-]{8,4096}$/.test(token)
      || typeof checkoutId !== 'string'
      || !playCheckoutIdPattern.test(checkoutId)))) {
    return Response.json({ success: false }, { status: 400 });
  }
  let stage = 'CONFIG';
  try {
    if (action === 'receipt') {
      const key = licensingKey();
      if (!key) throw new Error('Missing licensing key');
      stage = 'VERIFY';
      const receipt = readPlayReceipt(key, body.receipt, user.uid, product, checkoutId);
      if (!receipt) {
        await paymentEvent(user.uid, 'google-play', 'receipt_rejected');
        return Response.json({ success: false }, { status: 400 });
      }
      await activateUserMatePlus({
        userId: user.uid, email: user.email, gateway: 'google-play',
        orderId: receipt.orderId, captureId: `play-${receipt.tokenHash}`,
        durationMonths: playProducts[product].durationMonths, amount: null, currency: '',
        playReceipt: { checkoutId, product, tokenHash: receipt.tokenHash },
      });
      return Response.json({ success: true });
    }
    if (action === 'prepare') {
      try {
        if (!(await consumeQuota(user.uid, 'checkout', 5))) {
          await paymentEvent(user.uid, 'google-play', 'checkout_limit');
          return Response.json(
            { success: false, error: 'Too many checkout attempts. Retry in a minute.' },
            { status: 429 },
          );
        }
      } catch {
        // Rate limiting must not prevent a legitimate payment when the optional
        // quota document is temporarily unavailable.
      }
      if (local) {
        if (!licensingKey()) throw new Error('Missing licensing key');
      } else {
        const client = await publisherClient();
        stage = 'PRODUCT';
        await client.request({ url: `${root}/oneTimeProducts/${product}`, timeout: 10000 });
      }
      stage = 'CHECKOUT';
      const id = randomBytes(16).toString('hex');
      const durationMonths = playProducts[product].durationMonths;
      await adminDb.collection('checkout').doc(id).create({
        uid: user.uid,
        security: checkoutSecurity(request, 'google-play', body.device),
        product,
        plan: product === playYearProduct ? 'yearly' : 'monthly',
        durationMonths,
        gateway: 'google-play',
        status: 'pending',
        createdAt: FieldValue.serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + playCheckoutTtlMs),
      });
      return Response.json({
        account: playAccount(user.uid),
        product,
        durationMonths,
        checkoutId: id,
      });
    }
    stage = 'VERIFY';
    const client = await publisherClient();
    const get = async <T,>(path: string) => (await client.request<T>({ url: root + path, timeout: 10000 })).data;
    const path = `/purchases/products/${product}/tokens/${encodeURIComponent(token)}`;
    await redeemPlayPass(user.uid, token, product, checkoutId, {
      getPurchase: () => get(path),
      getOrder: id => get(`/orders/${encodeURIComponent(id)}`),
      getCheckout: async id =>
        (await adminDb.collection('checkout').doc(id).get()).data() as PlayCheckout | undefined,
      markGranted: async (id, tokenHash) => {
        await adminDb.collection('checkout').doc(id).update({
          status: 'granted',
          tokenHash,
          grantedAt: FieldValue.serverTimestamp(),
        });
      },
      markCompleted: async (id, tokenHash) => {
        await adminDb.collection('checkout').doc(id).update({
          status: 'completed',
          tokenHash,
          completedAt: FieldValue.serverTimestamp(),
        });
      },
      grant: payment => activateUserMatePlus({ ...payment, email: user.email, playCheckoutId: checkoutId }),
      consume: async () => {
        await client.request({ method: 'POST', url: root + path + ':consume', timeout: 10000 });
      },
    });
    return Response.json({ success: true });
  } catch (error) {
    if (stage === 'VERIFY' && error instanceof Error &&
      /^(Invalid Play checkout|Unconfirmed Play (checkout|retry)|Expired or reused checkout)$/.test(error.message))
      await paymentEvent(user.uid, 'google-play', 'checkout_conflict');
    // Publisher errors include purchase tokens and request headers. Do not log them.
    const status = (error as { response?: { status?: number } } | null)?.response?.status;
    const code = typeof status === 'number' && Number.isInteger(status) && status >= 400 && status < 600
      ? `${stage}-${status}` : stage;
    console.error('Google Play checkout failed', { code, product });
    return Response.json({ success: false, code }, { status: 503 });
  }
}
