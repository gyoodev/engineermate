import { expect, it, vi } from 'vitest';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

vi.mock('@/lib/request-user', () => ({ requestUser: async () => ({ uid: 'operator' }) }));

it('restricts payment details, preserves checkout context on retries and purges only private data', async () => {
  if (!/^(localhost|127\.0\.0\.1):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || ''))
    throw new Error('Local Firestore emulator required');
  const app = initializeApp({ projectId: 'demo-payment-security' }, 'payment-test');
  const db = getFirestore(app);
  vi.doMock('@/firebase/admin', () => ({ adminDb: db }));
  vi.stubEnv('CRON_SECRET', 'test-secret');
  vi.stubEnv('VERCEL', '1');
  try {
    const { checkoutSecurity, paymentEvent } = await import('../src/lib/payment-security');
    const { activateUserMatePlus } = await import('../src/lib/paypal');
    const { POST } = await import('../src/app/api/admin/payment-security/route');
    const { GET } = await import('../src/app/api/cron/payment-security/route');
    const suffix = Date.now();
    const orderId = `ORDER${suffix}`, captureId = `CAPTURE${suffix}`;
    const security = checkoutSecurity(new Request('https://example.org', {
      headers: { 'x-vercel-forwarded-for': '203.0.113.42', 'user-agent': 'iPhone OS 18_2' },
    }), 'paypal');
    await db.doc('users/customer').set({ roleId: 'user' });
    await db.doc(`checkout/${orderId}`).set({ uid: 'customer', security });
    const payment = { orderId, captureId, amount: 10, currency: 'EUR', userId: 'customer' };
    await activateUserMatePlus(payment);
    expect((await activateUserMatePlus(payment)).alreadyProcessed).toBe(true);
    expect((await db.doc(`checkout/${orderId}`).get()).get('security')).toBeUndefined();
    const receipt = await db.doc(`payments/${captureId}`).get();
    expect(receipt.get('platform')).toBe('ios');
    expect(JSON.stringify(receipt.data())).not.toContain('203.0.113.42');
    const view = (body: object) => POST(new Request('https://example.org', {
      method: 'POST', body: JSON.stringify(body),
    }));
    await db.doc('users/operator').set({ roleId: 'moderator' });
    expect((await view({ id: captureId })).status).toBe(403);
    await db.doc('users/operator').set({ roleId: 'admin' });
    await paymentEvent('customer', 'paypal', 'capture_unconfirmed');
    const result = await view({ id: captureId });
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect((await result.json()).details.ipAddress).toBe('203.0.113.42');
    expect((await (await view({ recent: true })).json()).events[0].reason).toBe('capture_unconfirmed');
    const privateRef = db.doc(`payment_security/${captureId}`);
    const expiresAt = Timestamp.fromMillis(1);
    await privateRef.update({ expiresAt });
    await db.doc('checkout/abandoned').set({ uid: 'customer', security: { ...security, expiresAt } });
    expect((await (await view({ id: captureId })).json()).details).toBeNull();
    expect((await GET(new Request('https://example.org'))).status).toBe(401);
    const purge = await GET(new Request('https://example.org', { headers: { authorization: 'Bearer test-secret' } }));
    expect(purge.status).toBe(200);
    expect((await privateRef.get()).exists).toBe(false);
    expect((await db.doc('checkout/abandoned').get()).data()).toEqual({ uid: 'customer' });
    expect((await receipt.ref.get()).get('status')).toBe('succeeded');
  } finally {
    vi.unstubAllEnvs();
    await deleteApp(app);
  }
}, 90000);
