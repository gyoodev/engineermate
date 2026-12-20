import { getPayPalAccessToken, getPayPalConfig } from "@/lib/paypal";
import { settle } from "@/lib/checkout";

export async function POST(req: Request) {
  const webhook_id = (await getPayPalConfig()).webhookId;
  if (!webhook_id) return new Response(null, { status: 503 });
  const headers = Object.fromEntries(
    [
      "auth-algo",
      "cert-url",
      "transmission-id",
      "transmission-sig",
      "transmission-time",
    ].map((k) => [k.replaceAll("-", "_"), req.headers.get(`paypal-${k}`)]),
  );
  if (Object.values(headers).some(value=>!value)) return new Response(null,{status:400});
  const event = await req.json();
  const { token, base } = await getPayPalAccessToken();
  const res = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ...headers, webhook_id, webhook_event: event }),
  });
  if (!res.ok || (await res.json()).verification_status !== "SUCCESS")
    return new Response(null, { status: 403 });
  if (
    event.event_type === "PAYMENT.CAPTURE.COMPLETED" &&
    !(await settle(event.resource?.supplementary_data?.related_ids?.order_id))
  )
    return new Response(null, { status: 409 });
  return new Response(null, { status: 204 });
}
