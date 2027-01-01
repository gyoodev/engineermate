import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response(null, { status: 401 });
  const now = Timestamp.now();
  let removed = 0;
  for (const name of ['checkout', 'payment_security', 'payment_security_events']) {
    const field = name === 'checkout' ? 'security.expiresAt' : 'expiresAt';
    const expired = adminDb.collection(name).where(field, '<=', now).limit(250);
    for (let page = 0; page < 20; page++) {
      const count = await adminDb.runTransaction(async tx => {
        const rows = await tx.get(expired);
        for (const row of rows.docs) {
          if (name === 'checkout') tx.update(row.ref, { security: FieldValue.delete() });
          else tx.delete(row.ref);
        }
        return rows.size;
      });
      removed += count;
      if (count < 250) break;
    }
  }
  return Response.json({ removed });
}
