import { createHash } from 'node:crypto';

import { playProduct, playYearProduct } from './play-products';
export { playProduct, playYearProduct };
export const playPackage = 'com.techmate.gkdev';
export type PlayProduct = typeof playProduct | typeof playYearProduct;
export const playProducts: Record<PlayProduct, { durationMonths: number }> = {
  [playProduct]: { durationMonths: 1 },
  [playYearProduct]: { durationMonths: 12 },
};
export const playCheckoutIdPattern = /^[a-f0-9]{32}$/;
export const playCheckoutTtlMs = 7 * 24 * 60 * 60 * 1000;
export const playAccount = (uid: string) => createHash('sha256').update(`techmate:play:${uid}`).digest('hex');

type Purchase = {
  purchaseState?: number; productId?: string; quantity?: number; consumptionState?: number;
  obfuscatedExternalAccountId?: string; obfuscatedExternalProfileId?: string;
  orderId?: string; purchaseType?: number;
};
type Order = {
  state?: string; orderId?: string; purchaseToken?: string;
  total?: { currencyCode?: string; units?: string; nanos?: number };
};
export type PlayCheckout = {
  uid?: string;
  product?: string;
  plan?: string;
  durationMonths?: number;
  status?: string;
  tokenHash?: string;
  expiresAt?: unknown;
};
type Grant = {
  userId: string; captureId: string; orderId: string; amount: number; currency: string;
  gateway: string; durationMonths: number;
};
type Publisher = {
  getPurchase: () => Promise<Purchase>;
  getOrder: (id: string) => Promise<Order>;
  getCheckout: (id: string) => Promise<PlayCheckout | undefined>;
  markGranted: (id: string, tokenHash: string) => Promise<void>;
  markCompleted: (id: string, tokenHash: string) => Promise<void>;
  grant: (payment: Grant) => Promise<unknown>;
  consume: () => Promise<void>;
};

function expirationMs(value: unknown) {
  if (typeof value === 'number') return value;
  if (value && typeof (value as { toMillis?: unknown }).toMillis === 'function')
    return (value as { toMillis: () => number }).toMillis();
  if (value && typeof (value as { seconds?: unknown }).seconds === 'number')
    return (value as { seconds: number }).seconds * 1000;
  return NaN;
}

export async function redeemPlayPass(
  uid: string,
  token: string,
  product: PlayProduct,
  checkoutId: string,
  publisher: Publisher,
) {
  if (!playCheckoutIdPattern.test(checkoutId)) throw new Error('Invalid Play checkout');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const plan = playProducts[product];
  const checkout = await publisher.getCheckout(checkoutId);
  if (!checkout || checkout.uid !== uid || checkout.product !== product
    || checkout.durationMonths !== plan.durationMonths
    || !['pending', 'granted', 'completed'].includes(checkout.status || '')) {
    throw new Error('Unconfirmed Play checkout');
  }
  const status = checkout.status!;
  if (status !== 'pending') {
    if (checkout.tokenHash !== tokenHash) throw new Error('Unconfirmed Play checkout');
  } else if (!(expirationMs(checkout.expiresAt) > Date.now())) {
    throw new Error('Expired Play checkout');
  }

  const purchase = await publisher.getPurchase();
  if (purchase.purchaseState !== 0 || purchase.obfuscatedExternalAccountId !== playAccount(uid)
    || (purchase.obfuscatedExternalProfileId !== undefined
      && purchase.obfuscatedExternalProfileId !== checkoutId)
    || purchase.productId !== product
    || (purchase.quantity ?? 1) !== 1 || !purchase.orderId
    || (purchase.purchaseType !== undefined && purchase.purchaseType !== 0)) {
    throw new Error('Unconfirmed Play purchase');
  }
  if (purchase.consumptionState === 1) {
    if (status === 'pending') throw new Error('Unconfirmed Play checkout');
    await publisher.markCompleted(checkoutId, tokenHash);
    return;
  }
  if (purchase.consumptionState !== undefined && purchase.consumptionState !== 0)
    throw new Error('Unconfirmed Play purchase');

  const order = await publisher.getOrder(purchase.orderId);
  const currency = order.total?.currencyCode;
  const amount = Number(order.total?.units ?? 0) + (order.total?.nanos ?? 0) / 1e9;
  if (order.state !== 'PROCESSED' || order.orderId !== purchase.orderId || order.purchaseToken !== token
    || !currency || !/^[A-Z]{3}$/.test(currency) || !Number.isFinite(amount) || amount < 0) {
    throw new Error('Unconfirmed Play order');
  }
  // The existing Firestore transaction deduplicates by captureId. If consumption
  // fails the device can safely deliver the same purchase again on resume.
  await publisher.grant({
    userId: uid, captureId: `play-${tokenHash}`,
    orderId: order.orderId, amount, currency, gateway: 'google-play',
    durationMonths: plan.durationMonths,
  });
  await publisher.markGranted(checkoutId, tokenHash);
  await publisher.consume();
  await publisher.markCompleted(checkoutId, tokenHash);
}
