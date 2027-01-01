import { consumeQuota } from "@/lib/request-user";
import { checkoutSecurity, paymentEvent } from "@/lib/payment-security";
import { checkoutUser } from "@/lib/checkout-user";
import { adminDb } from "@/firebase/admin";
import {
  createPayPalOrderOnServer,
  getPayPalConfig,
} from "@/lib/paypal";
import {
  annualMatePlusPrice,
  matePlusDurationMonths,
  normalizeMatePlusPlan,
} from "@/lib/mate-plus-plans";

export async function POST(req: Request) {
  const user = await checkoutUser(req);
  if (user instanceof Response) return user;
  try {
    return await startOrder(req, user.uid);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      "Checkout initialization failed",
      (error as { code?: string }).code || "gateway or database error",
      message,
    );
    return Response.json(
      {
        error:
          "Checkout could not start. No payment was taken. Please try again later.",
      },
      { status: 503 },
    );
  }
}

async function startOrder(req: Request, uid: string) {
  try {
    if (!(await consumeQuota(uid, "checkout", 5))) {
      await paymentEvent(uid, 'paypal', 'checkout_limit');
      return Response.json(
        { error: "Too many checkout attempts. Retry in a minute." },
        { status: 429 },
      );
    }
  } catch (error) {
    // Rate limiting must not prevent a legitimate payment when the optional
    // quota document is temporarily unavailable.
    console.error(
      "Checkout quota unavailable",
      (error as { code?: string }).code || "unknown",
    );
  }
  const body = await req.json().catch(() => null);
  const plan = normalizeMatePlusPlan(body?.plan);
  const settings = (await adminDb.doc("app_settings/general").get()).data();
  const regular = settings?.matePlusPrice > 0 ? settings?.matePlusPrice : 9.99;
  const discount = settings?.matePlusDiscountPrice;
  const monthlyPrice =
    settings?.matePlusDiscountEnabled && discount > 0 && discount < regular
      ? discount
      : regular;
  const price = plan === "yearly" ? annualMatePlusPrice(monthlyPrice) : monthlyPrice;
  if (!Number.isFinite(price) || body?.price !== price)
    return Response.json(
      { error: "Price changed. Refresh checkout." },
      { status: 409 },
    );
  const config = await getPayPalConfig();
  const currency = config.currency || "EUR";
  const { orderId } = await createPayPalOrderOnServer({
    price,
    userId: uid,
    currency,
    plan,
  });
  await adminDb
    .collection("checkout")
    .doc(orderId)
    .create({
      uid,
      security: checkoutSecurity(req, 'paypal', body?.device),
      cents: Math.round(price * 100),
      currency,
      plan,
      durationMonths: matePlusDurationMonths[plan],
    });
  return Response.json({ id: orderId });
}
