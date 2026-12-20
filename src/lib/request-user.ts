import { adminAuth, adminDb } from "@/firebase/admin";

export function getFirebaseRequestErrorCode(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  const code = (error as { code?: string })?.code || "";

  if (/incorrect "(aud|iss)" claim|project mismatch/i.test(message))
    return "project";
  if (
    [
      "auth/id-token-expired",
      "auth/id-token-revoked",
      "auth/invalid-id-token",
      "auth/user-disabled",
      "auth/user-not-found",
    ].includes(code)
  )
    return "session";
  if (code.startsWith("auth/")) return "auth";
  if (
    code.startsWith("7") ||
    code.startsWith("5") ||
    /firestore|permission denied|service account|credentials/i.test(message)
  )
    return "firestore";
  return "firebase";
}

// A Firestore service account may lack firebaseauth.users.get. When the
// privileged revocation lookup is unavailable, verify the signature locally
// and check the same user's status and revocation boundary via Firebase Auth.
async function lookupSession(token: string, key: string) {
  const claims = await adminAuth.verifyIdToken(token);
  const res = await fetch(
    "https://identitytoolkit.googleapis.com/v1/accounts:lookup",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key },
      body: JSON.stringify({ idToken: token }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    },
  );
  const data = await res.json();
  if (!res.ok) {
    if (
      [
        "USER_DISABLED",
        "USER_NOT_FOUND",
        "TOKEN_EXPIRED",
        "INVALID_ID_TOKEN",
      ].includes(data.error?.message)
    )
      return null;
    throw new Error("Firebase Auth lookup unavailable");
  }
  const record = data.users?.[0];
  if (!record || record.disabled || record.localId !== claims.uid) return null;
  const validSince = Number(record.validSince);
  if (!Number.isFinite(validSince) || validSince <= 0)
    throw new Error("Missing Firebase revocation boundary");
  return claims.auth_time >= validSince ? claims : null;
}

export async function requestUser(
  req: Request,
  reportServiceErrors = false,
  allowSignatureFallback = false,
) {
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
    const key =
      process.env.FIREBASE_AUTH_API_KEY ||
      process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (key) {
      try {
        return await lookupSession(token, key);
      } catch {
        console.error(
          "Firebase account lookup failed. Check Auth API key and service account permissions.",
        );
      }
    }

    // A service account may be allowed to verify token signatures but not to
    // call Firebase Auth's revocation endpoint. Do not lock staff out of the
    // settings tests in that case: the token is still cryptographically
    // verified, and requestAdmin performs a second private Firestore role
    // check. If an Auth API key is configured, the stricter lookup above is
    // used first.
    if (
      allowSignatureFallback &&
      [
        "auth/insufficient-permission",
        "auth/internal-error",
        "auth/invalid-credential",
      ].includes(code || "")
    ) {
      try {
        return await adminAuth.verifyIdToken(token, false);
      } catch {
        // Continue to the normal service-error response below.
      }
    }
    console.error("Firebase verification unavailable", code || "unknown");
    if (reportServiceErrors) throw error;
    return null;
  }
}

// Administrator access follows the private Firestore profile role. The custom
// claim stays supported for existing sessions and synchronized tokens, but a
// missing or stale claim must not lock out a verified profile administrator.
export async function requestAdmin(req: Request, reportServiceErrors = false) {
  const user = await requestUser(req, reportServiceErrors, true);
  if (!user) return null;
  if (user.admin === true) return user;
  if (!user.uid || user.uid.includes("/")) return null;
  try {
    const profile = await adminDb.collection("users").doc(user.uid).get();
    return profile.exists && profile.get("roleId") === "admin" ? user : null;
  } catch (error) {
    console.error(
      "Firebase admin role lookup failed",
      (error as { code?: string }).code || "unknown",
    );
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
