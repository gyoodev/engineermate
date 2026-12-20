import { adminDb } from "@/firebase/admin";
import { requestAdmin, consumeQuota } from "@/lib/request-user";
import { authenticatePayPal } from "@/lib/paypal";

// Only test persisted credentials. Never return the secret or OAuth token.
export async function POST(req: Request) {
  const fail = (status: number, code: string) =>
    Response.json({ code }, { status });
  let user;
  try {
    user = await requestAdmin(req, true);
  } catch (error) {
    const projectMismatch =
      error instanceof Error &&
      /incorrect "(aud|iss)" claim/i.test(error.message);
    return fail(503, projectMismatch ? "project" : "firebase");
  }
  if (!user) return fail(403, "admin");
  try {
    if (!(await consumeQuota(user.uid, "paypal-test", 4)))
      return fail(429, "limit");
    const saved = (await adminDb.doc("app_settings/general").get()).data();
    const clientId = saved?.paypalClientId?.trim();
    const clientSecret = saved?.paypalClientSecret?.trim();
    const environment = saved?.paypalEnvironment;
    if (
      !clientId ||
      !clientSecret ||
      !["live", "sandbox"].includes(environment)
    )
      return fail(400, "missing");
    try {
      await authenticatePayPal({
        clientId,
        clientSecret,
        environment,
        currency: "EUR",
      });
      return Response.json({ success: true, environment });
    } catch {
      return fail(502, "gateway");
    }
  } catch {
    return fail(503, "firestore");
  }
}
