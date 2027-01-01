import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';
import { requestUser } from '@/lib/request-user';
import { reviewSignals, type CheckoutSecurity } from '@/lib/payment-security';

const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(req: Request) {
  try {
    const user = await requestUser(req, true);
    if (!user || user.firebase?.sign_in_provider === 'anonymous' ||
      (await adminDb.collection('users').doc(user.uid).get()).get('roleId') !== 'admin')
      return new Response(null, { headers, status: 403 });
    const body = await req.json().catch(() => null);
    const now = Date.now();
    const events = adminDb.collection('payment_security_events');
    if (body?.recent === true) {
      const rows = await events.orderBy('lastAt', 'desc').limit(25).get();
      return Response.json({ events: rows.docs.filter(row => row.get('expiresAt').toMillis() > now)
        .map(row => ({
          userId: row.get('userId'), gateway: row.get('gateway'), reason: row.get('reason'),
          count: row.get('count'), lastAt: row.get('lastAt').toMillis(),
        })) }, { headers });
    }
    if (typeof body?.id !== 'string' || !/^[\w.-]{1,256}$/.test(body.id) || ['.', '..'].includes(body.id))
      return new Response(null, { headers, status: 400 });
    const collection = adminDb.collection('payment_security');
    type RecordData = CheckoutSecurity & { userId: string };
    const data = (await collection.doc(body.id).get()).data() as RecordData | undefined;
    if (!data || data.expiresAt.toMillis() <= now) return Response.json({ details: null }, { headers });
    const time = data.capturedAt.toMillis();
    // Bounded, advisory comparisons only. Shared networks and travel are normal.
    const [nearby, history] = await Promise.all([
      collection.where('capturedAt', '>=', Timestamp.fromMillis(time - 3600000))
        .where('capturedAt', '<=', Timestamp.fromMillis(time + 3600000)).limit(100).get(),
      events.where('userId', '==', data.userId).limit(200).get(),
    ]);
    const failures = history.docs.filter(row => row.get('expiresAt').toMillis() > now &&
      Math.abs(row.get('lastAt').toMillis() - time) <= 86400000 &&
      ['receipt_rejected', 'checkout_conflict', 'capture_unconfirmed'].includes(row.get('reason')))
      .reduce((sum, row) => sum + row.get('count'), 0);
    const samples = nearby.docs.filter(row => row.get('expiresAt').toMillis() > now)
      .map(row => row.data() as RecordData);
    return Response.json({ details: {
      device: data.device, ipAddress: data.ipAddress, location: data.location,
      capturedAt: time, expiresAt: data.expiresAt.toMillis(),
      flags: reviewSignals(data, samples, failures),
    } }, { headers });
  } catch {
    return new Response(null, { headers, status: 503 });
  }
}
