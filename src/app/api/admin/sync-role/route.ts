import { adminAuth, adminDb } from "@/firebase/admin";
import { requestUser } from "@/lib/request-user";

export async function POST(req: Request) {
  const caller = await requestUser(req);
  if (caller?.admin !== true) return new Response(null, { status: 403 });
  const { uid } = await req.json();
  if (typeof uid !== "string" || !uid || uid.includes("/"))
    return new Response(null, { status: 400 });
  const profile = (await adminDb.collection("users").doc(uid).get()).data();
  if (!profile) return new Response(null, { status: 404 });
  const account = await adminAuth.getUser(uid);
  const admin = profile.roleId === "admin";
  const moderator = profile.roleId === "moderator";
  await adminAuth.setCustomUserClaims(uid, {
    ...account.customClaims,
    admin,
    moderator,
  });
  if (
    (account.customClaims?.admin && !admin) ||
    (account.customClaims?.moderator && !moderator)
  )
    await adminAuth.revokeRefreshTokens(uid);
  await adminDb
    .collection("public_profiles")
    .doc(uid)
    .set({ name: profile.name || "", roleId: profile.roleId || "user" });
  return new Response(null, { status: 204 });
}
