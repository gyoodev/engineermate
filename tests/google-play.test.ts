import { it, expect, vi } from 'vitest';
import {
  playAccount,
  playProduct,
  playProducts,
  playYearProduct,
  redeemPlayPass,
  type PlayCheckout,
  type PlayProduct,
} from '../src/lib/google-play';
import { annualMatePlusPrice } from '../src/lib/mate-plus-plans';

const checkoutId = 'a'.repeat(32);
it('matches the one-time product IDs and durations in Play Console', () => {
  expect(playProducts).toEqual({
    techmate_1m: { durationMonths: 1 },
    techmate_12m: { durationMonths: 12 },
  });
});

function fixture(product: PlayProduct = playProduct, token = 'token') {
  const checkout: PlayCheckout & { status: string; tokenHash?: string } = {
    uid: 'user',
    product,
    plan: product === playYearProduct ? 'yearly' : 'monthly',
    durationMonths: product === playYearProduct ? 12 : 1,
    status: 'pending',
    expiresAt: Date.now() + 60_000,
  };
  const purchase = {
    purchaseState: 0,
    consumptionState: 0,
    obfuscatedExternalAccountId: playAccount('user'),
    obfuscatedExternalProfileId: checkoutId,
    orderId: 'GPA.123',
    productId: product,
    quantity: 1,
  };
  const order = {
    orderId: purchase.orderId,
    purchaseToken: token,
    state: 'PROCESSED',
    total: product === playYearProduct
      ? { currencyCode: 'EUR', units: '119', nanos: 880000000 }
      : { currencyCode: 'EUR', units: '9', nanos: 990000000 },
  };
  return {
    purchase,
    order,
    checkout,
    getPurchase: async () => purchase,
    getOrder: async () => order,
    getCheckout: async (id: string) => (id === checkoutId ? checkout : undefined),
    markGranted: vi.fn(async (_id: string, tokenHash: string) => {
      checkout.status = 'granted';
      checkout.tokenHash = tokenHash;
    }),
    markCompleted: vi.fn(async (_id: string, tokenHash: string) => {
      checkout.status = 'completed';
      checkout.tokenHash = tokenHash;
    }),
    grant: vi.fn(async () => {}),
    consume: vi.fn(async () => {}),
  };
}

it('uses the verified amount and retries consumption with the same payment ID', async () => {
  const p = fixture();
  p.consume.mockRejectedValueOnce(new Error('offline'));
  await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
  expect(p.checkout.status).toBe('granted');
  expect(p.markCompleted).not.toHaveBeenCalled();
  await redeemPlayPass('user', 'token', playProduct, checkoutId, p);
  expect(p.grant).toHaveBeenCalledWith(expect.objectContaining({
    amount: 9.99, currency: 'EUR', userId: 'user', gateway: 'google-play', durationMonths: 1,
  }));
  expect(p.grant.mock.calls[0]).toEqual(p.grant.mock.calls[1]);
  expect(p.grant.mock.invocationCallOrder[0]).toBeLessThan(p.consume.mock.invocationCallOrder[0]);
  expect(p.checkout.status).toBe('completed');
});

it('grants twelve months for one annual Play pass and calculates the website annual price from the admin monthly price', async () => {
  const p = fixture(playYearProduct);
  await redeemPlayPass('user', 'token', playYearProduct, checkoutId, p);
  expect(p.grant).toHaveBeenCalledWith(expect.objectContaining({
    amount: 119.88, currency: 'EUR', userId: 'user', gateway: 'google-play', durationMonths: 12,
  }));
  expect(annualMatePlusPrice(9.99)).toBe(119.88);
  expect(annualMatePlusPrice(14.5)).toBe(174);
});

it.each([
  { purchaseState: 2 },
  { consumptionState: 1 },
  { quantity: 2 },
  { productId: 'other' },
  { obfuscatedExternalAccountId: playAccount('other') },
  { obfuscatedExternalProfileId: 'b'.repeat(32) },
])('rejects invalid Play purchases %j', async changes => {
  const p = fixture();
  Object.assign(p.purchase, changes);
  await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
  expect(p.consume).not.toHaveBeenCalled();
});

it.each([{ state: 'REFUNDED' }, { purchaseToken: 'different' }, { orderId: 'other' }])(
  'checks the order %j',
  async changes => {
    const p = fixture();
    Object.assign(p.order, changes);
    await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
    expect(p.grant).not.toHaveBeenCalled();
    expect(p.consume).not.toHaveBeenCalled();
  },
);

it('cannot redeem a yearly purchase as a monthly pass', async () => {
  const p = fixture(playYearProduct);
  await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
});

it('keeps the purchase recoverable when Firebase fails', async () => {
  const p = fixture();
  p.grant.mockRejectedValueOnce(new Error('offline'));
  await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
  expect(p.consume).not.toHaveBeenCalled();
  expect(p.markGranted).not.toHaveBeenCalled();
  expect(p.checkout.status).toBe('pending');
});

it.each([
  ['missing', (p: ReturnType<typeof fixture>) => { p.getCheckout = async () => undefined; }],
  ['another user', (p: ReturnType<typeof fixture>) => { p.checkout.uid = 'other'; }],
  ['another product', (p: ReturnType<typeof fixture>) => { p.checkout.product = playYearProduct; }],
  ['another duration', (p: ReturnType<typeof fixture>) => { p.checkout.durationMonths = 12; }],
  ['expired', (p: ReturnType<typeof fixture>) => { p.checkout.expiresAt = Date.now() - 1; }],
  ['unknown status', (p: ReturnType<typeof fixture>) => { p.checkout.status = 'other'; }],
  ['missing expiry', (p: ReturnType<typeof fixture>) => { p.checkout.expiresAt = null; }],
])('rejects an invalid pending checkout: %s', async (_name, change) => {
  const p = fixture();
  change(p);
  await expect(redeemPlayPass('user', 'token', playProduct, checkoutId, p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
  expect(p.consume).not.toHaveBeenCalled();
});

it('rejects a malformed checkout ID before reading anything', async () => {
  const p = fixture();
  await expect(redeemPlayPass('user', 'token', playProduct, 'not-an-id', p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
});

it('does not allow a completed checkout to authorize another purchase token', async () => {
  const p = fixture();
  await redeemPlayPass('user', 'token', playProduct, checkoutId, p);
  expect(p.checkout.status).toBe('completed');
  await expect(
    redeemPlayPass('user', 'other-token', playProduct, checkoutId, p),
  ).rejects.toThrow('Unconfirmed Play checkout');
  expect(p.grant).toHaveBeenCalledTimes(1);
  expect(p.consume).toHaveBeenCalledTimes(1);
});

it('treats an already consumed purchase for the same checkout as settled', async () => {
  const p = fixture();
  await redeemPlayPass('user', 'token', playProduct, checkoutId, p);
  p.purchase.consumptionState = 1;
  await redeemPlayPass('user', 'token', playProduct, checkoutId, p);
  expect(p.grant).toHaveBeenCalledTimes(1);
  expect(p.consume).toHaveBeenCalledTimes(1);
  expect(p.checkout.status).toBe('completed');
});
