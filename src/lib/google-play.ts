import { createHash } from 'node:crypto';

export const playProduct = 'mate_plus_month';
export const playYearProduct = 'mate_plus_year';
export const playPackage = 'app.techmate.mobile';
export type PlayProduct = typeof playProduct | typeof playYearProduct;
export const playProducts: Record<PlayProduct, { durationMonths: number }> = {
  [playProduct]: { durationMonths: 1 },
  [playYearProduct]: { durationMonths: 12 },
};
export const playAccount = (uid: string) => createHash('sha256').update(`techmate:play:${uid}`).digest('hex');

type Purchase = {
  purchaseState?: number; productId?: string; quantity?: number; consumptionState?: number;
  obfuscatedExternalAccountId?: string; orderId?: string; purchaseType?: number;
};
type Order = {
  state?: string; orderId?: string; purchaseToken?: string;
  total?: { currencyCode?: string; units?: string; nanos?: number };
};
type Grant = {
  userId: string; captureId: string; orderId: string; amount: number; currency: string;
  gateway: string; durationMonths: number;
};
type Publisher = {
  getPurchase: () => Promise<Purchase>;
  getOrder: (id: string) => Promise<Order>;
  grant: (payment: Grant) => Promise<unknown>;
  consume: () => Promise<void>;
};

export async function redeemPlayPass(
  uid: string,
  token: string,
  product: PlayProduct,
  publisher: Publisher,
) {
  const plan = playProducts[product];
  const purchase = await publisher.getPurchase();
  if (purchase.purchaseState !== 0 || purchase.obfuscatedExternalAccountId !== playAccount(uid)
    || purchase.productId !== product
    || (purchase.quantity ?? 1) !== 1 || purchase.consumptionState !== 0
    || !purchase.orderId || (purchase.purchaseType !== undefined && purchase.purchaseType !== 0)) {
    throw new Error('Unconfirmed Play purchase');
  }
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
    userId: uid, captureId: `play-${createHash('sha256').update(token).digest('hex')}`,
    orderId: order.orderId, amount, currency, gateway: 'google-play',
    durationMonths: plan.durationMonths,
  });
  await publisher.consume();
}
