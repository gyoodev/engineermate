import { consumeQuota } from "@/lib/request-user";
import { checkoutUser } from "@/lib/checkout-user";
import { adminDb } from "@/firebase/admin";
import {
  createPayPalOrderOnServer,
  getPayPalConfig,
} from "@/lib/paypal";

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
    if (!(await consumeQuota(uid, "checkout", 5)))
      return Response.json(
        { error: "Too many checkout attempts. Retry in a minute." },
        { status: 429 },
      );
  } catch (error) {
    // Rate limiting must not prevent a legitimate payment when the optional
    // quota document is temporarily unavailable.
    console.error(
      "Checkout quota unavailable",
      (error as { code?: string }).code || "unknown",
    );
  }
  const settings = (await adminDb.doc("app_settings/general").get()).data();
  const regular = settings?.matePlusPrice > 0 ? settings?.matePlusPrice : 9.99;
  const discount = settings?.matePlusDiscountPrice;
  const price =
    settings?.matePlusDiscountEnabled && discount > 0 && discount < regular
      ? discount
      : regular;
  if (!Number.isFinite(price) || (await req.json()).price !== price)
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
  });
  await adminDb
    .collection("checkout")
    .doc(orderId)
    .create({ uid, cents: Math.round(price * 100), currency });
  return Response.json({ id: orderId });
}
