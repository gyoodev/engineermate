import { adminAuth, adminDb } from "@/firebase/admin";

export async function requestUser(req: Request) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  return adminAuth.verifyIdToken(token, true).catch(() => null);
}

export async function consumeQuota(
  uid: string,
  operation: string,
  limit: number,
) {
  const ref = adminDb.collection("quotas").doc(`${operation}_${uid}`);
  return adminDb.runTransaction(async (tx) => {
    const prior = (await tx.get(ref)).data();
    const minute = Math.floor(Date.now() / 60000);
    const count = prior?.minute === minute ? prior.count : 0;
    if (count >= limit) return false;
    tx.set(ref, { minute, count: count + 1 });
    return true;
  });
}
