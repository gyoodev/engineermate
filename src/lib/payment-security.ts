import { isIP } from 'node:net';
import { createHash } from 'node:crypto';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/firebase/admin';

const retention = 30 * 86400000;
type Gateway = 'paypal' | 'google-play';

function text(value: unknown, length = 64) {
  if (typeof value !== 'string') return null;
  return value.slice(0, length).replace(/[\p{Cc}\p{Cf}]/gu, '').trim() || null;
}

export function checkoutSecurity(req: Request, gateway: Gateway, hints?: unknown) {
  const data = (hints ?? {}) as Record<string, unknown>;
  const play = gateway === 'google-play';
  const native = (play && data.native || {}) as Record<string, unknown>;
  const ua = req.headers.get('user-agent')?.slice(0, 1024) || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && data.touchMac === true);
  const appVersion = text(native.appVersion, 32);
  const browser = ua.match(/(Edg|OPR|SamsungBrowser|FxiOS|CriOS|Firefox)\/([\d.]+)/)
    ?? ua.match(/(Chrome|Version)\/([\d.]+)/);
  const os = play ? 'Android' : ios ? 'iOS' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : null;
  // Only Vercel's edge provides these headers. Never use a caller's JSON or
  // an arbitrary X-Forwarded-For chain to identify the payer.
  const edge = (name: string) => process.env.VERCEL === '1' ? req.headers.get(`x-vercel-${name}`) : null;
  const ip = edge('forwarded-for')?.trim();
  const city = edge('ip-city');
  let decodedCity = city;
  try { if (city) decodedCity = decodeURIComponent(city); } catch { decodedCity = null; }
  const now = Date.now();
  return {
    platform: play ? 'android' : ios ? 'ios' : 'web',
    appVersion: appVersion && /^\d+(\.\d+){1,3}$/.test(appVersion) ? appVersion : null,
    versionCode: typeof native.versionCode === 'number' && Number.isSafeInteger(native.versionCode)
      && native.versionCode > 0 ? native.versionCode : null,
    device: {
      manufacturer: text(native.manufacturer), model: text(native.model), os,
      osVersion: text(native.osVersion, 24) ?? text(ua.match(/(?:Android |OS |Windows NT |Mac OS X )([\d._]+)/)?.[1]?.replaceAll('_', '.'), 24),
      browser: !play && browser ? text(`${browser[1] === 'Version' ? 'Safari' : browser[1]} ${browser[2]}`) : null,
      standalone: !play && data.standalone === true,
      language: text(data.language ?? req.headers.get('accept-language')?.split(',')[0], 24),
      timezone: text(data.timezone),
    },
    ipAddress: ip && isIP(ip) ? ip : null,
    location: { countryCode: text(edge('ip-country'), 2), region: text(edge('ip-country-region')), city: text(decodedCity) },
    integrityStatus: 'not_checked',
    capturedAt: Timestamp.fromMillis(now),
    expiresAt: Timestamp.fromMillis(now + retention),
  };
}

export type CheckoutSecurity = ReturnType<typeof checkoutSecurity>;

type Snapshot = CheckoutSecurity & { userId: string };
export function reviewSignals(target: Snapshot, samples: Snapshot[], failures: number) {
  const nearby = samples.filter(row =>
    Math.abs(row.capturedAt.toMillis() - target.capturedAt.toMillis()) <= 3600000);
  const shared = new Set(nearby.filter(row => row.ipAddress === target.ipAddress).map(row => row.userId));
  const flags: string[] = [];
  if (target.ipAddress && shared.size >= 3) flags.push('shared');
  if (target.location.countryCode && nearby.some(row => row.userId === target.userId &&
    row.location.countryCode && row.location.countryCode !== target.location.countryCode)) flags.push('travel');
  if (failures >= 3) flags.push('failures');
  return flags;
}

// Aggregate retries per account/day to bound event storage. Never persist
// raw receipts, authentication headers, tokens or gateway error payloads.
export async function paymentEvent(uid: string, gateway: Gateway,
  reason: 'receipt_rejected' | 'capture_unconfirmed' | 'checkout_limit' | 'checkout_conflict') {
  try {
    const now = Date.now();
    const id = createHash('sha256').update(JSON.stringify([uid, gateway, reason, Math.floor(now / 86400000)])).digest('hex');
    await adminDb.collection('payment_security_events').doc(id).set({
      userId: uid, gateway, reason, count: FieldValue.increment(1),
      lastAt: Timestamp.fromMillis(now), expiresAt: Timestamp.fromMillis(now + retention),
    }, { merge: true });
  } catch {
    console.warn('Payment event recording unavailable');
  }
}
