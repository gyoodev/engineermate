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

const root = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${playPackage}`;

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
  if ((action !== 'prepare' && action !== 'verify')
    || (action === 'verify' && (typeof token !== 'string'
      || !/^[a-zA-Z0-9._~+=-]{8,4096}$/.test(token)
      || typeof checkoutId !== 'string'
      || !playCheckoutIdPattern.test(checkoutId)))) {
    return Response.json({ success: false }, { status: 400 });
  }
  try {
    const secret = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    if (!secret) throw new Error('Play not configured');
    const credentials = JSON.parse(secret);
    if (credentials.type !== 'service_account') throw new Error('Invalid credentials');
    const auth = new GoogleAuth({
      credentials, scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });
    const client = await auth.getClient();
    const get = async <T,>(path: string) => (await client.request<T>({ url: root + path, timeout: 10000 })).data;
    if (action === 'prepare') {
      try {
        if (!(await consumeQuota(user.uid, 'checkout', 5)))
          return Response.json(
            { success: false, error: 'Too many checkout attempts. Retry in a minute.' },
            { status: 429 },
          );
      } catch {
        // Rate limiting must not prevent a legitimate payment when the optional
        // quota document is temporarily unavailable.
      }
      await get(`/oneTimeProducts/${product}`);
      const id = randomBytes(16).toString('hex');
      const durationMonths = playProducts[product].durationMonths;
      await adminDb.collection('checkout').doc(id).create({
        uid: user.uid,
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
      grant: payment => activateUserMatePlus({ ...payment, email: user.email }),
      consume: async () => {
        await client.request({ method: 'POST', url: root + path + ':consume', timeout: 10000 });
      },
    });
    return Response.json({ success: true });
  } catch {
    // Publisher errors include purchase tokens and request headers. Do not log them.
    return Response.json({ success: false }, { status: 503 });
  }
}
