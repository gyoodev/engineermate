import { consumeQuota } from "@/lib/request-user";
import { checkoutUser } from "@/lib/checkout-user";
import { adminDb } from "@/firebase/admin";
import { createPayPalOrderOnServer } from "@/lib/paypal";

export async function POST(req: Request) {
  const user = await checkoutUser(req);
  if (user instanceof Response) return user;
  if (!(await consumeQuota(user.uid, "checkout", 5)))
    return Response.json(
      { error: "Too many checkout attempts. Retry in a minute." },
      { status: 429 },
    );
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
  const { orderId } = await createPayPalOrderOnServer({
    price,
    userId: user.uid,
    currency: "EUR",
  });
  await adminDb
    .collection("checkout")
    .doc(orderId)
    .create({ uid: user.uid, cents: Math.round(price * 100) });
  return Response.json({ id: orderId });
}
