import { GoogleAuth } from 'google-auth-library';
import { checkoutUser } from '@/lib/checkout-user';
import {
  playAccount,
  playPackage,
  playProduct,
  playYearProduct,
  playProducts,
  type PlayProduct,
  redeemPlayPass,
} from '@/lib/google-play';
import { activateUserMatePlus } from '@/lib/paypal';

const root = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${playPackage}`;

export async function POST(request: Request) {
  const user = await checkoutUser(request);
  if (user instanceof Response) return user;
  const body = await request.json().catch(() => null);
  const token = body?.token;
  if (body?.product !== playProduct && body?.product !== playYearProduct)
    return Response.json({ success: false }, { status: 400 });
  const product: PlayProduct = body.product;
  if (body?.action !== 'prepare' && (body?.action !== 'verify' ||
    typeof token !== 'string' || !/^[a-zA-Z0-9._~+=-]{8,4096}$/.test(token))) {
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
    if (body.action === 'prepare') {
      await get(`/oneTimeProducts/${product}`);
      return Response.json({ account: playAccount(user.uid), product, durationMonths: playProducts[product].durationMonths });
    }
    const path = `/purchases/products/${product}/tokens/${encodeURIComponent(token)}`;
    await redeemPlayPass(user.uid, token, product, {
      getPurchase: () => get(path),
      getOrder: id => get(`/orders/${encodeURIComponent(id)}`),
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
