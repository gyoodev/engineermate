import { adminAuth, adminDb } from "@/firebase/admin";
import { requestUser } from "@/lib/request-user";

// Bootstrap only the authenticated account. A legacy profile role alone is
// not proof of authority. Never accept a target UID from the request body.
export async function POST(req: Request) {
  const fail = (status: number, code: string) => Response.json({ code }, { status });
  const user = await requestUser(req, true).catch(() => undefined);
  if (user === undefined) return fail(503, "verification");
  if (!user || user.firebase?.sign_in_provider === "anonymous") return fail(401, "session");
  const trusted = (process.env.TRUSTED_ADMINS || "").split(",").map(uid => uid.trim()).filter(Boolean);
  if (!trusted.includes(user.uid) || user.uid.includes("/")) return fail(403, "unlisted");
  try {
    const profile = await adminDb.collection("users").doc(user.uid).get();
    if (profile.get("roleId") !== "admin") return fail(403, "profile");
    const account = await adminAuth.getUser(user.uid);
    if (account.disabled) return fail(403, "disabled");
    if (account.customClaims?.admin !== true) {
      await adminAuth.setCustomUserClaims(user.uid, { ...account.customClaims, admin: true });
    }
    return new Response(null, {status:204});
  } catch (error) {
    console.error("Admin access recovery failed", (error as {code?:string}).code);
    return fail(503, "credentials");
  }
}
