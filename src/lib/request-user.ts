import { adminAuth, adminDb } from "@/firebase/admin";

export async function requestUser(req: Request, reportServiceErrors = false) {
  const token = req.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token, true);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (
      reportServiceErrors &&
      code === "auth/argument-error" &&
      error instanceof Error &&
      /incorrect "(aud|iss)" claim/.test(error.message)
    ) {
      console.error(
        "Firebase token project mismatch. Check Firebase Admin and client project IDs.",
      );
      throw error;
    }
    if (
      [
        "auth/id-token-expired",
        "auth/id-token-revoked",
        "auth/invalid-id-token",
        "auth/user-disabled",
        "auth/user-not-found",
        "auth/argument-error",
      ].includes(code || "")
    )
      return null;
    console.error("Firebase verification unavailable", code || "unknown");
    if (reportServiceErrors) throw error;
    return null;
  }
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
