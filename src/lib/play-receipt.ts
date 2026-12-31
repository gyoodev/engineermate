import { createHash, createPublicKey, verify, type KeyObject } from 'node:crypto';
import { playAccount, playPackage, type PlayProduct } from './google-play';

export function licensingKey() {
  const encoded = process.env.GOOGLE_PLAY_LICENSE_KEY?.replace(/\s/g, '');
  if (!encoded) return null;
  try {
    const key = createPublicKey({ key: Buffer.from(encoded, 'base64'), format: 'der', type: 'spki' });
    return key.asymmetricKeyType === 'rsa' ? key : null;
  } catch {
    return null;
  }
}

// Verify the exact bytes signed by Play. Never accept a public key from a caller.
export function readPlayReceipt(key: KeyObject, receipt: unknown, uid: string, product: PlayProduct, checkoutId: string) {
  if (typeof receipt !== 'string' || receipt.length > 32768) return null;
  try {
    const { original, signature } = JSON.parse(receipt);
    if (typeof original !== 'string' || typeof signature !== 'string'
      || !verify('RSA-SHA1', Buffer.from(original), key, Buffer.from(signature, 'base64'))) return null;
    const data = JSON.parse(original);
    // Raw Play JSON uses 0 for purchased; BillingClient maps that to PURCHASED (1).
    const token = data.purchaseToken ?? data.token;
    const products = data.productIds ?? [data.productId];
    if (data.packageName !== playPackage || data.purchaseState !== 0
      || !Array.isArray(products) || products.length !== 1 || products[0] !== product
      || (data.productId !== undefined && data.productId !== product)
      || (data.quantity ?? 1) !== 1 || data.suspended === true
      || data.obfuscatedAccountId !== playAccount(uid) || data.obfuscatedProfileId !== checkoutId
      || typeof token !== 'string' || !token || typeof data.orderId !== 'string' || !data.orderId) return null;
    return { tokenHash: createHash('sha256').update(token).digest('hex'), orderId: data.orderId as string };
  } catch {
    return null;
  }
}
