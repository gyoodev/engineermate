import { requestAdmin } from "@/lib/request-user";
import { authenticatePayPal, getPayPalConfig } from "@/lib/paypal";

// Only test persisted credentials. Never return the secret or OAuth token.
export async function POST(req: Request) {
  const fail = (status: number, code: string) =>
    Response.json({ code }, { status });
  try {
    const user = await requestAdmin(req, true);
    if (!user) return fail(403, "session");
    const body = await req.json().catch(() => ({}));
    const saved = await getPayPalConfig();
    const override = body?.configOverride || {};
    const clientId = String(override.clientId || saved.clientId || "").trim();
    const clientSecret = String(
      override.clientSecret || saved.clientSecret || "",
    ).trim();
    const environment =
      override.environment === "sandbox" || override.environment === "live"
        ? override.environment
        : saved.environment;
    const currency = String(
      override.currency || saved.currency || "EUR",
    ).toUpperCase();
    if (!clientId || !clientSecret) return fail(400, "missing");
    try {
      await authenticatePayPal({
        clientId,
        clientSecret,
        environment,
        currency,
      });
      return Response.json({ success: true, environment });
    } catch {
      return fail(502, "gateway");
    }
  } catch (error) {
    const projectMismatch =
      error instanceof Error &&
      /incorrect "(aud|iss)" claim/i.test(error.message);
    return fail(503, projectMismatch ? "project" : "firebase");
  }
}
