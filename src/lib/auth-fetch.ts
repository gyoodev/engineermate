import { getAuth, type Auth } from "firebase/auth";
import type { MatePlusPlan } from "./mate-plus-plans";
import { checkoutDevice } from "./checkout-device";

export async function authFetch(path: string, init: RequestInit = {}) {
  const auth = getAuth();
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user || !path.startsWith("/api/")) throw new Error("Sign in required");
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return fetch(path, { ...init, headers, redirect: "error" });
}

// PayPal callbacks can run long after the buttons were mounted.
export async function checkoutPost(
  auth: Auth,
  expectedUid: string,
  path: "/api/paypal/create-order" | "/api/paypal/capture-order",
  payload: { price: number; plan?: MatePlusPlan; currency?: string } | { orderId: string },
) {
  await auth.authStateReady();
  async function send(refresh: boolean) {
    const active = auth.currentUser;
    if (!active || active.uid !== expectedUid) {
      throw new Error("Your account changed. Reopen checkout to continue.");
    }
    const token = await active.getIdToken(refresh);
    return fetch(path, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(path === "/api/paypal/create-order"
        ? { ...payload, device: checkoutDevice() } : payload),
      redirect: "error",
    });
  }
  const response = await send(false);
  // Only retry a rejection before the server initiates a payment.
  return response.status === 401 ? send(true) : response;
}
