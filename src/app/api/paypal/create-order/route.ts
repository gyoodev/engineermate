import { requestUser, consumeQuota } from "@/lib/request-user";
import { adminDb } from "@/firebase/admin";
import { createPayPalOrderOnServer } from "@/lib/paypal";

export async function POST(req: Request) {
  const user = await requestUser(req);
  if (!user?.email)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  if (!(await consumeQuota(user.uid, "checkout", 5)))
    return new Response(null, { status: 429 });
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
    email: user.email,
    currency: "EUR",
  });
  await adminDb
    .collection("checkout")
    .doc(orderId)
    .create({ uid: user.uid, cents: Math.round(price * 100) });
  return Response.json({ id: orderId });
}
