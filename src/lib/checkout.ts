import { adminDb } from "@/firebase/admin";
import {
  activateUserMatePlus,
  capturePayPalOrderOnServer,
  getPayPalOrderOnServer,
} from "./paypal";

export async function settle(orderId: string, uid?: string) {
  if (typeof orderId !== "string" || !/^[A-Z0-9]{8,40}$/i.test(orderId))
    return false;
  const order = (
    await adminDb.collection("checkout").doc(orderId).get()
  ).data();
  if (!order || (uid && order.uid !== uid)) return false;
  let payment = await getPayPalOrderOnServer(orderId);
  const matches = () =>
    payment.orderId === orderId &&
    payment.userId === order.uid &&
    payment.currency === (order.currency || "EUR") &&
    Math.round(Number(payment.amount) * 100) === order.cents;
  if (!matches()) return false;
  if (uid && payment.status === "APPROVED")
    payment = await capturePayPalOrderOnServer(orderId);
  if (
    !matches() ||
    payment.status !== "COMPLETED" ||
    !payment.captureId ||
    payment.captureId === orderId
  )
    return false;
  await activateUserMatePlus({
    userId: order.uid,
    orderId,
    captureId: payment.captureId,
    email: payment.email,
    amount: payment.amount,
    currency: payment.currency,
    gateway: "paypal",
    durationMonths: Number.isInteger(order.durationMonths) && order.durationMonths > 0
      ? order.durationMonths
      : order.plan === "yearly" ? 12 : 1,
  });
  return true;
}
