import { it, expect, vi } from 'vitest';
import {
  playAccount,
  playProduct,
  playYearProduct,
  redeemPlayPass,
} from '../src/lib/google-play';
import { annualMatePlusPrice } from '../src/lib/mate-plus-plans';

function fixture(product: typeof playProduct | typeof playYearProduct = playProduct) {
  const purchase = { purchaseState: 0, consumptionState: 0, obfuscatedExternalAccountId: playAccount('user'),
    orderId: 'GPA.123', productId: product, quantity: 1 };
  const order = { orderId: purchase.orderId, purchaseToken: 'token', state: 'PROCESSED',
    total: product === playYearProduct
      ? { currencyCode: 'EUR', units: '119', nanos: 880000000 }
      : { currencyCode: 'EUR', units: '9', nanos: 990000000 } };
  return { purchase, order, getPurchase: async () => purchase, getOrder: async () => order,
    grant: vi.fn(async () => {}), consume: vi.fn(async () => {}) };
}
it('uses the verified amount and retries consumption with the same payment ID', async () => {
  const p = fixture();
  p.consume.mockRejectedValueOnce(new Error('offline'));
  await expect(redeemPlayPass('user','token',playProduct,p)).rejects.toThrow();
  await redeemPlayPass('user','token',playProduct,p);
  expect(p.grant).toHaveBeenCalledWith(expect.objectContaining({amount:9.99,currency:'EUR',userId:'user',gateway:'google-play',durationMonths:1}));
  expect(p.grant.mock.calls[0]).toEqual(p.grant.mock.calls[1]);
  expect(p.grant.mock.invocationCallOrder[0]).toBeLessThan(p.consume.mock.invocationCallOrder[0]);
});
it('grants twelve months for one annual Play pass and calculates the website annual price from the admin monthly price', async () => {
  const p = fixture(playYearProduct);
  await redeemPlayPass('user','token',playYearProduct,p);
  expect(p.grant).toHaveBeenCalledWith(expect.objectContaining({
    amount:119.88,currency:'EUR',userId:'user',gateway:'google-play',durationMonths:12,
  }));
  expect(annualMatePlusPrice(9.99)).toBe(119.88);
  expect(annualMatePlusPrice(14.5)).toBe(174);
});
it.each([{purchaseState:2},{consumptionState:1},{quantity:2},{productId:'other'},{obfuscatedExternalAccountId:playAccount('other')}])
('rejects invalid Play purchases %j', async changes => {
  const p = fixture();
  Object.assign(p.purchase,changes);
  await expect(redeemPlayPass('user','token',playProduct,p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
});
it.each([{state:'REFUNDED'},{purchaseToken:'different'},{orderId:'other'}])('checks the order %j',async changes=>{
  const p = fixture();
  Object.assign(p.order,changes);
  await expect(redeemPlayPass('user','token',playProduct,p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
});
it('cannot redeem a yearly purchase as a monthly pass', async () => {
  const p = fixture(playYearProduct);
  await expect(redeemPlayPass('user','token',playProduct,p)).rejects.toThrow();
  expect(p.grant).not.toHaveBeenCalled();
});
it('keeps the purchase recoverable when Firebase fails', async () => {
  const p = fixture();
  p.grant.mockRejectedValueOnce(new Error('offline'));
  await expect(redeemPlayPass('user','token',playProduct,p)).rejects.toThrow();
  expect(p.consume).not.toHaveBeenCalled();
});
