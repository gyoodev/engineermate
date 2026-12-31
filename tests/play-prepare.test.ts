import { afterEach, expect, it, vi } from 'vitest';
import { GET, POST } from '../src/app/api/google-play/route';
import { generateKeyPairSync, sign } from 'node:crypto';
import { playAccount } from '../src/lib/google-play';
import { activateUserMatePlus } from '@/lib/paypal';

const mocks = vi.hoisted(() => ({ request: vi.fn(), create: vi.fn(), runTransaction: vi.fn() }));
vi.mock('@/lib/checkout-user', () => ({ checkoutUser: async () => ({ uid: 'customer' }) }));
vi.mock('@/lib/request-user', () => ({ consumeQuota: async () => true }));
vi.mock('@/lib/paypal', () => ({ activateUserMatePlus: vi.fn() }));
vi.mock('@/firebase/admin', () => ({
  adminDb: {
    runTransaction: mocks.runTransaction,
    collection: (name: string) => ({ doc: (id: string) => ({ name, id, create: mocks.create }) }),
  },
}));
vi.mock('google-auth-library', () => ({
  GoogleAuth: class { async getClient() { return { request: mocks.request }; } },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

it('prepares and verifies Android receipts without Publisher credentials', async () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
  vi.stubEnv('GOOGLE_PLAY_LICENSE_KEY', key);
  vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON', '');
  expect(await GET().json()).toEqual({ key });
  const product = 'techmate_12m';
  const post = (body: object) => POST(new Request('https://example.org/api/google-play', {
    method: 'POST', body: JSON.stringify({ product, localBilling: true, ...body }),
  }));
  const { checkoutId } = await (await post({ action: 'prepare' })).json();
  expect(checkoutId).toMatch(/^[a-f0-9]{32}$/);
  const submit = (override: object, tamper = false) => {
    const original = JSON.stringify({
      packageName: 'com.techmate.gkdev', productId: product, orderId: 'GPA.123',
      purchaseState: 0, purchaseToken: 'fixture', obfuscatedAccountId: playAccount('customer'),
      obfuscatedProfileId: checkoutId, ...override,
    });
    const signature = sign('RSA-SHA1', Buffer.from(original), privateKey).toString('base64');
    return post({ action: 'receipt', checkoutId,
      receipt: JSON.stringify({ original: tamper ? original + ' ' : original, signature }) });
  };
  expect((await submit({}, true)).status).toBe(400);
  for (const change of [{ purchaseState: 4 }, { quantity: 2 }, { packageName: 'other' },
    { obfuscatedProfileId: 'other' }, { obfuscatedAccountId: 'other' }, { productId: 'techmate_1m' }]) {
    expect((await submit(change)).status).toBe(400);
  }
  expect(activateUserMatePlus).not.toHaveBeenCalled();
  expect((await submit({})).status).toBe(200);
  expect(activateUserMatePlus).toHaveBeenCalledWith(expect.objectContaining({
    durationMonths: 12, amount: null, userId: 'customer', orderId: 'GPA.123',
  }));
  expect(mocks.request).not.toHaveBeenCalled();
});

it('grants a signed pass once and refuses a different token against the same checkout', async () => {
  const { activateUserMatePlus: grant } = await vi.importActual<typeof import('@/lib/paypal')>('@/lib/paypal');
  const checkout = {
    uid: 'customer', gateway: 'google-play', durationMonths: 1, product: 'techmate_1m',
    status: 'pending', expiresAt: { toMillis: () => Date.now() + 60000 },
  };
  const rows: Record<string, object> = { checkout, users: { roleId: 'user' } };
  const tx = {
    get: async ({ name }: { name: string }) => ({ exists: !!rows[name], data: () => rows[name] }),
    update: vi.fn(({ name }, values) => Object.assign(rows[name], values)),
    set: vi.fn(({ name }, values) => { rows[name] = values; }),
  };
  mocks.runTransaction.mockImplementation(fn => fn(tx));
  const payment = {
    userId: 'customer', gateway: 'google-play', orderId: 'GPA.123', captureId: 'play-first',
    amount: null, currency: '', durationMonths: 1,
    playReceipt: { checkoutId: 'a'.repeat(32), product: checkout.product, tokenHash: 'first' },
  };
  await expect(grant(payment)).resolves.toMatchObject({ alreadyProcessed: false });
  expect(rows.checkout).toMatchObject({ status: 'granted', tokenHash: 'first' });
  expect(rows.payments).toMatchObject({ amountCents: null, currency: null });
  tx.update.mockClear();
  tx.set.mockClear();
  await expect(grant(payment)).resolves.toMatchObject({ alreadyProcessed: true });
  await expect(grant({ ...payment, captureId: 'play-other',
    playReceipt: { ...payment.playReceipt, tokenHash: 'other' } })).rejects.toThrow();
  expect(tx.update).not.toHaveBeenCalled();
  expect(tx.set).not.toHaveBeenCalled();
});

it('distinguishes setup, Publisher access and database failures before launching Play', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const prepare = () => POST(new Request('https://example.org/api/google-play', {
    method: 'POST', body: JSON.stringify({ action: 'prepare', product: 'techmate_1m' }),
  })).then(res => res.json());
  vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON', '');
  expect(await prepare()).toEqual({ success: false, code: 'CONFIG' });
  vi.stubEnv('GOOGLE_PLAY_SERVICE_ACCOUNT_JSON', JSON.stringify({
    type: 'service_account', client_email: 'test@example.org', private_key: 'fixture',
  }));
  mocks.request.mockRejectedValueOnce({ response: { status: 403 }, message: 'sensitive' });
  expect(await prepare()).toEqual({ success: false, code: 'PRODUCT-403' });
  expect(mocks.create).not.toHaveBeenCalled();
  mocks.request.mockResolvedValue({ data: {} });
  mocks.create.mockRejectedValueOnce(new Error('sensitive'));
  expect(await prepare()).toEqual({ success: false, code: 'CHECKOUT' });
  expect(JSON.stringify(log.mock.calls)).not.toContain('sensitive');
  expect(await prepare()).toMatchObject({
    product: 'techmate_1m', durationMonths: 1, checkoutId: expect.stringMatching(/^[a-f0-9]{32}$/),
  });
});
