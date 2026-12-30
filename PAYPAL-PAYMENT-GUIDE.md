# PayPal Payment Integration Guide

This document explains **step by step** how the PayPal payment flow in TechMate is configured and how it works, so you can reuse the same pattern in another project.

The TechMate implementation is a **server-verified one-time payment** for a fixed-duration pass:

- **Monthly pass:** 1 month
- **Yearly pass:** 12 months
- **Renewal:** none automatic — the user buys again when the pass expires
- **Currency:** configurable, default `EUR`
- **Framework:** Next.js App Router, TypeScript, Firebase Auth + Firestore, React

> Important: this is **not** a PayPal auto-renewing Subscription product. It uses **PayPal Orders v2** with `intent: "CAPTURE"`. Access is granted by updating the user's own Firestore document after the capture is verified on the server.

---

## Table of Contents

1. [How the complete flow works](#1-how-the-complete-flow-works)
2. [What you need before starting](#2-what-you-need-before-starting)
3. [Step 1 — Configure PayPal in the PayPal Developer Dashboard](#3-step-1--configure-paypal-in-the-paypal-developer-dashboard)
4. [Step 2 — Configure credentials and environment variables](#4-step-2--configure-credentials-and-environment-variables)
5. [Step 3 — Set up Firestore data and security rules](#5-step-3--set-up-firestore-data-and-security-rules)
6. [Step 4 — Implement the server-side PayPal client](#6-step-4--implement-the-server-side-paypal-client)
7. [Step 5 — Create the order endpoint](#7-step-5--create-the-order-endpoint)
8. [Step 6 — Verify, capture, and settle a payment](#8-step-6--verify-capture-and-settle-a-payment)
9. [Step 7 — Activate access in a Firestore transaction](#9-step-7--activate-access-in-a-firestore-transaction)
10. [Step 8 — Add the PayPal webhook](#10-step-8--add-the-paypal-webhook)
11. [Step 9 — Expose public config and add an admin connection test](#11-step-9--expose-public-config-and-add-an-admin-connection-test)
12. [Step 10 — Add the PayPal buttons to the checkout page](#12-step-10--add-the-paypal-buttons-to-the-checkout-page)
13. [Step 11 — Expire access when a pass ends](#13-step-11--expire-access-when-a-pass-ends)
14. [Step 12 — Test the integration before going live](#14-step-12--test-the-integration-before-going-live)
15. [Step 13 — Go live checklist](#15-step-13--go-live-checklist)
16. [Step 14 — Port it to another project](#16-step-14--port-it-to-another-project)
17. [Security rules you must not skip](#17-security-rules-you-must-not-skip)
18. [Troubleshooting](#18-troubleshooting)
19. [File reference map](#19-file-reference-map)

---

## 1. How the complete flow works

```text
Browser (signed-in user)
  |
  | 1. GET /api/paypal/config
  |    <- { clientId, environment, currency }  (never returns the secret)
  |
  | 2. User selects Monthly or Yearly and clicks PayPal
  |
  | 3. POST /api/paypal/create-order  { price, plan }
  |    Authorization: Bearer <Firebase ID token>
  v
Next.js server
  | - Verifies Firebase ID token (anonymous users rejected)
  | - Rate-limits to 5 order attempts per minute per user
  | - Recomputes price from Firestore (never trusts the browser price)
  | - Rejects stale prices with HTTP 409
  | - Gets OAuth access token using Client ID + Secret
  | - Creates PayPal order with intent CAPTURE
  | - Stores checkout/{paypalOrderId} = { uid, cents, currency, plan, durationMonths }
  | - Returns { id: paypalOrderId }
  v
PayPal checkout window (approval only — no money captured yet)
  |
  | 4. User approves payment. PayPal calls onApprove({ orderID }).
  |
  | 5. POST /api/paypal/capture-order  { orderId }
  |    Authorization: Bearer <Firebase ID token>
  v
Next.js server
  | - Loads checkout/{orderId}; confirms it belongs to this user
  | - Fetches the order from PayPal
  | - Verifies orderId, custom_id == user uid, currency, and amount in cents
  | - If APPROVED, captures the order
  | - Re-verifies the capture result is COMPLETED with a real capture ID
  | - Runs a Firestore transaction:
  |     * idempotency check using payments/{captureId}
  |     * extends users/{uid}.subscriptionEndDate by 1 or 12 months
  |     * sets role to mate+ (preserving admin/moderator)
  |     * updates public_profiles/{uid}
  |     * writes payments/{captureId}
  |     * writes subscriptions/{newDoc}
  | - Returns { success: true }
  v
UI shows success and redirects to the premium area
```

There is also an asynchronous reconciliation path:

```text
PayPal
  |
  | POST /api/paypal/webhook   (event PAYMENT.CAPTURE.COMPLETED)
  v
Next.js server
  | - Verifies the PayPal webhook signature through PayPal's verify API
  | - Reads order_id from the event
  | - Calls the same settle() verification + activation logic
  | - Returns 204 on success; 409 on a recoverable failure so PayPal retries
```

**Why a webhook if the browser already captures?** The webhook is a backup. If the user closes the browser tab or the network drops after PayPal captures the money, PayPal still notifies the server and the access is granted. The webhook never starts a new charge; it only reconciles an existing captured order.

---

## 2. What you need before starting

- A **PayPal Business account** (required for live payments)
- A **PayPal Developer Dashboard** account at <https://developer.paypal.com/>
- A web application with:
  - A server runtime (Node 18+; TechMate uses Node 22.13+)
  - HTTPS in production
  - User authentication (TechMate uses Firebase Auth)
  - A database to store checkout records, payments, and user access (TechMate uses Firestore)
- A public HTTPS URL for the webhook in production (local testing needs a tunnel such as ngrok or Cloudflare Tunnel)

Packages used by TechMate:

```bash
npm install @paypal/react-paypal-js
npm install firebase firebase-admin
```

The server calls PayPal's REST API directly with `fetch`; the `@paypal/paypal-server-sdk` package is listed in this repository but is **not required** by this implementation.

---

## 3. Step 1 — Configure PayPal in the PayPal Developer Dashboard

### 3.1 Create REST API credentials

1. Sign in at <https://developer.paypal.com/dashboard/applications>.
2. Create or open an app.
3. Do this twice: once under **Sandbox** and once under **Live**.
4. Copy:
   - **Client ID**
   - **Secret** (click "Show" and copy it once)
5. Keep sandbox and live credentials separate. A common failure is using a sandbox Client ID with the live API URL, or the reverse.

PayPal API base URLs used in the code:

| Environment | Base URL |
|---|---|
| Sandbox | `https://api-m.sandbox.paypal.com` |
| Live | `https://api-m.paypal.com` |

### 3.2 Create the webhook

In the same PayPal app, open **Webhooks** and add an endpoint:

```text
https://YOUR_DOMAIN.com/api/paypal/webhook
```

Subscribe to at least:

```text
PAYMENT.CAPTURE.COMPLETED
```

Copy the **Webhook ID** (not the webhook URL — the ID looks like `4LH837190V...`). You will store it as `PAYPAL_WEBHOOK_ID` or in admin settings.

Important:

- Create a separate webhook for **Sandbox** and **Live**.
- Use the matching environment's Webhook ID. A live webhook ID will not verify sandbox events.
- PayPal cannot reach `localhost`; use a public HTTPS tunnel or deployed URL for local webhook testing.

### 3.3 Prepare a sandbox buyer account

In the Developer Dashboard, under **Sandbox → Accounts**, create or use a **Personal** sandbox buyer account. You will log in with that account during sandbox checkout. Business sandbox accounts are the receiver; the buyer is the Personal account.

---

## 4. Step 2 — Configure credentials and environment variables

TechMate supports two configuration sources, checked in this order for **each field**:

1. Firestore document `app_settings/general` (edited in **Admin → Settings → PayPal Gateway**)
2. Server environment variables

So a value saved in Firestore overrides the environment variable for that field. If you prefer secrets only in environment variables, leave the corresponding Firestore fields empty.

### 4.1 Supported variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `PAYPAL_CLIENT_ID` | Yes | — | Server uses this; can also be read from admin settings |
| `PAYPAL_CLIENT_SECRET` | Yes | — | **Never** prefix with `NEXT_PUBLIC_` |
| `PAYPAL_ENVIRONMENT` | No | `live` | `sandbox` or `live` |
| `PAYPAL_CURRENCY` | No | `EUR` | Uppercased; must be supported by your PayPal account |
| `PAYPAL_WEBHOOK_ID` | For webhook | — | From the matching PayPal app/environment |
| `PAYPAL_EMAIL` | No | — | Optional display metadata; not used to route payments |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | No | — | Fallback for Client ID only; the client ID is public anyway |

Firestore fields in `app_settings/general`:

```text
paypalClientId
paypalClientSecret
paypalEnvironment        // "sandbox" | "live"
paypalCurrency           // e.g. "EUR"
paypalWebhookId
paypalEmail              // optional
```

### 4.2 Security warning about storing the secret

TechMate's admin page writes PayPal settings directly to `app_settings/general`, and `firestore.rules` restricts that document to admins. That works, but anyone who can read that Firestore document or a backup can read the secret.

**For a new project, the safer pattern is:**

- Keep `PAYPAL_CLIENT_SECRET` only in server environment variables / a secret manager.
- Store only non-secret values in Firestore if you need an admin UI.
- Never put the secret in a `NEXT_PUBLIC_*` variable or return it from an API.

### 4.3 Example `.env.local` (never commit this file)

```dotenv
PAYPAL_CLIENT_ID=your_sandbox_or_live_client_id
PAYPAL_CLIENT_SECRET=your_sandbox_or_live_secret
PAYPAL_ENVIRONMENT=sandbox
PAYPAL_CURRENCY=EUR
PAYPAL_WEBHOOK_ID=your_webhook_id
```

### 4.4 Firebase prerequisites

Checkout uses Firebase Admin on the server. Configure one of:

- `FIREBASE_SERVICE_ACCOUNT` (JSON or base64 JSON), or
- `FIREBASE_SERVICE_ACCOUNT_JSON`, or
- `FIREBASE_ADMIN_SERVICE_ACCOUNT`, or
- `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`, or
- Application Default Credentials on a Google-hosted runtime

Also configure the browser Firebase variables from `src/firebase/config.ts`:

```text
NEXT_PUBLIC_FIREBASE_API_KEY
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
NEXT_PUBLIC_FIREBASE_PROJECT_ID
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
NEXT_PUBLIC_FIREBASE_APP_ID
```

The browser project and server service account must belong to the **same Firebase project**. Optionally set `FIREBASE_AUTH_API_KEY` on the server for session-revocation checks.

---

## 5. Step 3 — Set up Firestore data and security rules

### 5.1 Collections used

| Path | Purpose | Who writes |
|---|---|---|
| `app_settings/general` | PayPal config, pricing, other admin settings | Admin SDK / admin client |
| `public_settings/general` | Public monthly price and discount only | Admin client; readable by all |
| `checkout/{paypalOrderId}` | Server-created checkout binding: `uid`, `cents`, `currency`, `plan`, `durationMonths` | Server only |
| `payments/{captureId}` | Payment receipt and idempotency key | Server only |
| `subscriptions/{autoId}` | Access pass record with start/end dates | Server only |
| `users/{uid}` | User access state: role, `isMatePlus`, `subscriptionStatus`, `subscriptionEndDate` | Server only (for these fields) |
| `public_profiles/{uid}` | Public role badge | Server only |
| `quotas/checkout_{uid}` | Per-minute order creation counter | Server only |

`checkout` and `quotas` have **no** permissive rule in TechMate's rules, so client access is denied by default. The Admin SDK bypasses security rules and can write them.

### 5.2 Essential rule fragments

From `firestore.rules`:

```javascript
match /public_settings/general {
  allow read: if true;
  allow write: if isAdmin();
}

match /payments/{paymentId} {
  allow read: if isSignedIn() && (
    resource.data.userId == request.auth.uid || isAdmin() || isModerator()
  );
  allow write: if isAdmin();
}

match /subscriptions/{subscriptionId} {
  allow read: if isSignedIn() && (
    resource.data.userId == request.auth.uid || isAdmin() || isModerator()
  );
  allow create, update: if isAdmin();
  allow delete: if false;
}

match /app_settings/{settingId} {
  allow read, write: if isAdmin();
}
```

Also make sure `users/{userId}` does **not** let a normal user update `roleId`, `isMatePlus`, `subscriptionStatus`, or `subscriptionEndDate` themselves. In TechMate, the self-update allowlist in `firestore.rules` excludes all of those fields.

### 5.3 Public settings must exclude secrets

When the admin saves settings, TechMate copies only pricing/public fields into `public_settings/general`:

```ts
const publicFields = [
  'siteName', 'contactChannels', 'maintenanceMode', 'showNotification',
  'notificationMessage', 'matePlusPrice', 'matePlusDiscountEnabled',
  'matePlusDiscountPrice',
];
```

PayPal credentials are written only to `app_settings/general`. The browser never reads that document for the checkout page; it loads client-safe config from `/api/paypal/config`.

---

## 6. Step 4 — Implement the server-side PayPal client

Create a server-only module, e.g. `src/lib/paypal.ts`. It needs four responsibilities:

1. Load config (Firestore overrides env)
2. Get an OAuth2 access token
3. Create/get/capture orders
4. Activate access transactionally

### 6.1 Load config with environment fallback

```ts
import { adminDb } from '@/firebase/admin';

export interface PayPalSystemConfig {
  clientId: string;
  clientSecret: string;
  environment: 'sandbox' | 'live';
  currency: string;
  email?: string;
  webhookId?: string;
}

export async function getPayPalConfig(): Promise<PayPalSystemConfig> {
  let dbSettings: any = null;
  try {
    const snap = await adminDb.collection('app_settings').doc('general').get();
    if (snap.exists) dbSettings = snap.data();
  } catch (e) {
    console.warn('Could not read PayPal settings; using env defaults.', e);
  }

  const rawEnv = (
    dbSettings?.paypalEnvironment ||
    process.env.PAYPAL_ENVIRONMENT ||
    'live'
  ).toLowerCase();

  return {
    clientId:
      dbSettings?.paypalClientId?.trim() ||
      process.env.PAYPAL_CLIENT_ID?.trim() ||
      process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID?.trim() ||
      '',
    clientSecret:
      dbSettings?.paypalClientSecret?.trim() ||
      process.env.PAYPAL_CLIENT_SECRET?.trim() ||
      '',
    environment: rawEnv === 'sandbox' ? 'sandbox' : 'live',
    currency: (dbSettings?.paypalCurrency || process.env.PAYPAL_CURRENCY || 'EUR')
      .trim()
      .toUpperCase(),
    email: dbSettings?.paypalEmail?.trim() || process.env.PAYPAL_EMAIL?.trim() || '',
    webhookId:
      dbSettings?.paypalWebhookId?.trim() ||
      process.env.PAYPAL_WEBHOOK_ID?.trim() ||
      '',
  };
}
```

### 6.2 Get an OAuth2 access token

PayPal uses HTTP Basic auth with `Client ID:Secret`:

```ts
export function getPayPalApiBase(environment: 'sandbox' | 'live' = 'live') {
  return environment === 'sandbox'
    ? 'https://api-m.sandbox.paypal.com'
    : 'https://api-m.paypal.com';
}

export async function authenticatePayPal(config: PayPalSystemConfig) {
  if (!config.clientId || !config.clientSecret) {
    throw new Error('PayPal Client ID or Secret Key is not configured.');
  }

  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const base = getPayPalApiBase(config.environment);

  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST',
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
    body: 'grant_type=client_credentials',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    cache: 'no-store',
  });

  if (!res.ok) throw new Error(`PayPal authentication failed (${res.status})`);
  const data = await res.json();
  if (!data.access_token) throw new Error('PayPal did not issue an access token');
  return { token: data.access_token as string, base, config };
}
```

The real implementation in `src/lib/paypal.ts` also logs sanitized error details and supports a config override for the admin connection test.

### 6.3 Create an order

Key fields:

- `intent: 'CAPTURE'` — approve now, capture later
- `purchase_units[0].amount.value` — string with 2 decimals
- `purchase_units[0].custom_id` — the Firebase `uid` (the link back to your user)
- `Prefer: return=representation` — return the full order
- `NO_SHIPPING` — no physical goods, so do not collect an address

```ts
export async function createPayPalOrderOnServer({
  price,
  userId,
  currency = 'EUR',
  plan = 'monthly',
}: {
  price: number;
  userId: string;
  currency?: string;
  plan?: 'monthly' | 'yearly';
}) {
  const { token, base, config } = await authenticatePayPal(await getPayPalConfig());

  const payload = {
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: 'default',
      description: `TechMate Mate+ Pass (${plan === 'yearly' ? '12 Months' : '1 Month'})`,
      custom_id: userId,
      amount: {
        currency_code: (currency || config.currency || 'EUR').toUpperCase(),
        value: Number(price).toFixed(2),
      },
    }],
    application_context: {
      brand_name: 'TechMate',
      shipping_preference: 'NO_SHIPPING',
      user_action: 'PAY_NOW',
    },
  };

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
    cache: 'no-store',
  });

  const data = await res.json();
  if (!res.ok || !data.id) {
    const detail = data.details?.[0]?.description || data.message || 'PayPal rejected order creation';
    throw new Error(detail);
  }
  return { orderId: data.id as string };
}
```

### 6.4 Read and capture an order

When reading an order, extract the capture if it exists; otherwise fall back to the order-level fields:

```ts
const purchaseUnit = data.purchase_units?.[0];
const capture = purchaseUnit?.payments?.captures?.[0];

const captureId = capture?.id || data.id;
const status = capture?.status || data.status;
const customId = capture?.custom_id || purchaseUnit?.custom_id;
const amount = capture?.amount?.value || purchaseUnit?.amount?.value || '0.00';
const currency = capture?.amount?.currency_code || purchaseUnit?.amount?.currency_code || 'EUR';
```

`custom_id` is the `uid` string. The implementation also tolerates JSON in `custom_id` (old format) by parsing `{ userId, email }`.

Capture endpoint:

```text
POST {base}/v2/checkout/orders/{orderId}/capture
Authorization: Bearer {accessToken}
Content-Type: application/json
Prefer: return=representation
```

Handle "already captured" safely: if PayPal returns an error indicating the order was already captured (for example `ORDER_ALREADY_CAPTURED` or `UNPROCESSABLE_ENTITY`), fetch the order again with `GET /v2/checkout/orders/{orderId}` instead of charging again. This makes browser retries and webhook reconciliation safe.

---

## 7. Step 5 — Create the order endpoint

File: `src/app/api/paypal/create-order/route.ts`

The endpoint must do all of the following, in this order:

1. **Authenticate** the Firebase ID token and reject anonymous users.
2. **Rate-limit** order attempts (TechMate uses 5/minute per user).
3. **Normalize the plan** (`yearly`, otherwise `monthly`).
4. **Read prices from Firestore** and compute the authoritative price:
   - regular monthly price: `app_settings.matePlusPrice > 0 ? matePlusPrice : 9.99`
   - discounted monthly price: used only when discount is enabled, `> 0`, and `< regular`
   - yearly price: `Number((monthlyPrice * 12).toFixed(2))`
5. **Reject a stale client price** with HTTP 409 so the UI refreshes.
6. **Create the PayPal order** on the server.
7. **Persist a checkout binding** `checkout/{orderId}` before returning the order ID.

The checkout document is critical — it is the server's record of what the user is allowed to buy:

```ts
{
  uid: user.uid,
  cents: Math.round(price * 100),
  currency,
  plan,                         // "monthly" | "yearly"
  durationMonths: plan === 'yearly' ? 12 : 1,
}
```

Simplified route body:

```ts
export async function POST(req: Request) {
  const user = await checkoutUser(req);
  if (user instanceof Response) return user;

  try {
    if (!(await consumeQuota(user.uid, 'checkout', 5))) {
      return Response.json(
        { error: 'Too many checkout attempts. Retry in a minute.' },
        { status: 429 },
      );
    }

    const body = await req.json().catch(() => null);
    const plan = normalizeMatePlusPlan(body?.plan);
    const settings = (await adminDb.doc('app_settings/general').get()).data();

    const regular = settings?.matePlusPrice > 0 ? settings.matePlusPrice : 9.99;
    const discount = settings?.matePlusDiscountPrice;
    const monthlyPrice =
      settings?.matePlusDiscountEnabled && discount > 0 && discount < regular
        ? discount
        : regular;
    const price = plan === 'yearly' ? annualMatePlusPrice(monthlyPrice) : monthlyPrice;

    if (!Number.isFinite(price) || body?.price !== price) {
      return Response.json({ error: 'Price changed. Refresh checkout.' }, { status: 409 });
    }

    const currency = (await getPayPalConfig()).currency || 'EUR';
    const { orderId } = await createPayPalOrderOnServer({
      price, userId: user.uid, currency, plan,
    });

    await adminDb.collection('checkout').doc(orderId).create({
      uid: user.uid,
      cents: Math.round(price * 100),
      currency,
      plan,
      durationMonths: matePlusDurationMonths[plan],
    });

    return Response.json({ id: orderId });
  } catch (error) {
    console.error('Checkout initialization failed', error);
    return Response.json(
      { error: 'Checkout could not start. No payment was taken. Please try again later.' },
      { status: 503 },
    );
  }
}
```

### Authentication helper

`checkoutUser(req)` in `src/lib/checkout-user.ts` wraps `requestUser` and returns a `401` if:

- the token is missing/invalid/expired/revoked, or
- the Firebase sign-in provider is `anonymous`.

If the verification service is unavailable it returns `503` instead of allowing checkout. Do not fall back to an unauthenticated user.

### Rate limiting

`consumeQuota(uid, 'checkout', 5)` in `src/lib/request-user.ts` uses a Firestore transaction on `quotas/checkout_{uid}` with a one-minute bucket. If the quota read fails, TechMate logs it and continues rather than blocking a legitimate payment. In a high-traffic project, use a dedicated rate limiter (Upstash, Redis, etc.).

---

## 8. Step 6 — Verify, capture, and settle a payment

Files:

- `src/lib/checkout.ts` — `settle(orderId, uid?)`
- `src/app/api/paypal/capture-order/route.ts` — authenticated capture endpoint
- Webhook route reuses the same `settle()` function

Never activate access based only on a browser callback. The server must independently fetch the order from PayPal and verify every binding.

### 8.1 The `settle()` function

```ts
export async function settle(orderId: string, uid?: string) {
  if (typeof orderId !== 'string' || !/^[A-Z0-9]{8,40}$/i.test(orderId)) return false;

  const order = (await adminDb.collection('checkout').doc(orderId).get()).data();
  if (!order) return false;
  if (uid && order.uid !== uid) return false;

  let payment = await getPayPalOrderOnServer(orderId);

  const matches = () =>
    payment.orderId === orderId &&
    payment.userId === order.uid &&
    payment.currency === (order.currency || 'EUR') &&
    Math.round(Number(payment.amount) * 100) === order.cents;

  if (!matches()) return false;

  // Only the interactive capture endpoint may initiate a capture.
  // The webhook calls settle(orderId) without uid and never captures.
  if (uid && payment.status === 'APPROVED') {
    payment = await capturePayPalOrderOnServer(orderId);
  }

  if (
    !matches() ||
    payment.status !== 'COMPLETED' ||
    !payment.captureId ||
    payment.captureId === orderId
  ) return false;

  await activateUserMatePlus({
    userId: order.uid,
    orderId,
    captureId: payment.captureId,
    email: payment.email,
    amount: payment.amount,
    currency: payment.currency,
    gateway: 'paypal',
    durationMonths:
      Number.isInteger(order.durationMonths) && order.durationMonths > 0
        ? order.durationMonths
        : order.plan === 'yearly' ? 12 : 1,
  });

  return true;
}
```

What each check protects against:

| Check | Why it matters |
|---|---|
| Order ID format regex | Rejects garbage/path-like input before DB/PayPal calls |
| `checkout/{orderId}` exists | Only orders created by your server are accepted |
| `order.uid === uid` | A signed-in user cannot settle someone else's order |
| `payment.orderId === orderId` | PayPal response matches the order requested |
| `payment.userId === order.uid` | `custom_id` in PayPal matches the checkout owner |
| Currency matches checkout | Prevents a different-currency capture from being accepted |
| Amount in cents matches checkout | Prevents paying a smaller amount than the pass price |
| `status === 'COMPLETED'` | Only a completed capture grants access |
| `captureId` exists and differs from order ID | Ensures a real capture transaction ID is used as idempotency key |
| `durationMonths` from `checkout` | Client cannot upgrade a 1-month payment to 12 months |

The order is re-checked **after** capture because the capture response is authoritative for the captured amount and status.

### 8.2 Capture endpoint

File: `src/app/api/paypal/capture-order/route.ts`

```ts
export async function POST(req: Request) {
  const user = await checkoutUser(req);
  if (user instanceof Response) return user;

  try {
    if (await settle((await req.json()).orderId, user.uid)) {
      return Response.json({ success: true });
    }
  } catch (error) {
    console.error('Settlement failed', error);
  }

  return Response.json(
    { error: 'Activation unconfirmed. Check payment status before retrying.' },
    { status: 409 },
  );
}
```

Returning `409` is intentional: the client must not assume failure means no money moved. The server may have captured the payment but failed to confirm activation; the webhook or a retry reconciles it.

---

## 9. Step 7 — Activate access in a Firestore transaction

Function: `activateUserMatePlus()` in `src/lib/paypal.ts`

Use a single Firestore transaction so user access, payment record, and pass record stay consistent. Use the **PayPal capture ID** as the payment document ID so duplicate calls are idempotent.

Steps inside the transaction:

1. Read `payments/{captureId}`.
   - If it already exists with `status === 'succeeded'`, return `{ success: true, alreadyProcessed: true }` without extending again.
2. Read `users/{uid}`; throw if missing.
3. Compute the new end date:
   - Start from the current time.
   - If `user.subscriptionEndDate` is in the future, start from that date (so buying early stacks duration).
   - Add `durationMonths` calendar months.
4. Preserve staff roles; otherwise set the user to `mate+`:
   - Update `users/{uid}`:
     ```ts
     {
       roleId,                    // existing admin/moderator, else "mate+"
       isMatePlus: true,
       subscriptionStatus: 'active',
       subscriptionEndDate,
       updatedAt: FieldValue.serverTimestamp(),
     }
     ```
   - Update `public_profiles/{uid}` with `{ roleId }` merge.
5. Validate and record the payment in `payments/{captureId}`:
   ```ts
   {
     id: captureId,
     orderId,
     userId: uid,
     email,
     amount: Number(amount),
     amountCents: Math.round(Number(amount) * 100),
     amountValue: Number(amount).toFixed(2),
     currency: currency.toLowerCase(),
     status: 'succeeded',
     gateway: 'paypal',
     durationMonths,
     createdDate: FieldValue.serverTimestamp(),
   }
   ```
6. Create a subscription pass row in `subscriptions/{autoId}`:
   ```ts
   {
     userId: uid,
     status: 'active',
     planId: durationMonths === 1 ? 'mate_plus_monthly' : `mate_plus_${durationMonths}m`,
     startDate: FieldValue.serverTimestamp(),
     endDate: subscriptionEndDate,
     createdDate: FieldValue.serverTimestamp(),
     paymentId: captureId,
   }
   ```

Important: `users/{uid}.subscriptionEndDate` is the source of truth for access checks. `subscriptions` rows are history/records and are separately expired by the scheduled job.

---

## 10. Step 8 — Add the PayPal webhook

File: `src/app/api/paypal/webhook/route.ts`

```ts
export async function POST(req: Request) {
  const webhook_id = (await getPayPalConfig()).webhookId;
  if (!webhook_id) return new Response(null, { status: 503 });

  const headers = Object.fromEntries(
    [
      'auth-algo', 'cert-url', 'transmission-id',
      'transmission-sig', 'transmission-time',
    ].map((k) => [k.replaceAll('-', '_'), req.headers.get(`paypal-${k}`)]),
  );

  if (Object.values(headers).some((value) => !value)) {
    return new Response(null, { status: 400 });
  }

  const event = await req.json();
  const { token, base } = await getPayPalAccessToken();

  const res = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...headers, webhook_id, webhook_event: event }),
  });

  if (!res.ok || (await res.json()).verification_status !== 'SUCCESS') {
    return new Response(null, { status: 403 });
  }

  if (
    event.event_type === 'PAYMENT.CAPTURE.COMPLETED' &&
    !(await settle(event.resource?.supplementary_data?.related_ids?.order_id))
  ) {
    return new Response(null, { status: 409 });
  }

  return new Response(null, { status: 204 });
}
```

Key points:

- **Verify signatures** via PayPal's API; do not trust the raw event body.
- **Return 503** when the webhook ID is not configured, so it is obvious why events fail during setup.
- **Return 409** when settlement fails (e.g., checkout doc missing, amount mismatch, transient database error) so PayPal retries.
- **Return 204** for success and for verified events you do not handle.
- The webhook calls `settle(orderId)` **without** a `uid`, so it never triggers a capture; it only verifies and activates an already-completed capture.
- Webhook delivery is at-least-once; `payments/{captureId}` idempotency prevents double extensions.

---

## 11. Step 9 — Expose public config and add an admin connection test

### 11.1 Public config endpoint

File: `src/app/api/paypal/config/route.ts`

```ts
export async function GET() {
  const config = await getPayPalConfig();
  if (!config.clientId) {
    return Response.json({ error: 'PayPal Client ID is not configured.' }, { status: 503 });
  }
  return Response.json({
    clientId: config.clientId,
    environment: config.environment,
    currency: config.currency || 'EUR',
  });
}
```

This returns **only** values safe for the browser. Never return `clientSecret`, `webhookId`, or `PAYPAL_EMAIL`.

### 11.2 Admin connection test

File: `src/app/api/admin/test-paypal/route.ts`

- Requires an authenticated admin (`requestAdmin` checks the private user profile role or admin claim).
- Loads saved config and optionally accepts `configOverride` for testing unsaved form values.
- Calls only the OAuth token endpoint — **no order is created and no payment is taken**.
- Returns `{ success: true, environment }` or a generic error code without leaking PayPal internals or secrets.

In the TechMate admin UI, the **Test connection** button is disabled while the form has unsaved changes, so save settings first, then test.

---

## 12. Step 10 — Add the PayPal buttons to the checkout page

TechMate's checkout page is `src/app/subscription/page.tsx`.

### 12.1 Load config on the client

```tsx
const [paypalConfig, setPaypalConfig] = useState<{
  clientId: string;
  currency: string;
  environment: 'sandbox' | 'live';
} | null>(null);

useEffect(() => {
  fetch('/api/paypal/config')
    .then(async (res) => (res.ok ? res.json() : Promise.reject()))
    .then((data) => setPaypalConfig({
      clientId: data.clientId,
      currency: data.currency || 'EUR',
      environment: data.environment === 'sandbox' ? 'sandbox' : 'live',
    }))
    .catch(() => setConfigFailed(true));
}, []);
```

In this project the config is skipped for the Android Play build (detected by `TechMatePlay/` in the user agent) because Android uses Google Play Billing instead. Native Capacitor users get an external-browser link to the same checkout page, since PayPal checkout is more reliable outside an embedded WebView.

### 12.2 Render the buttons

```tsx
<PayPalScriptProvider
  key={`${paypalConfig.environment}:${paypalConfig.clientId}:${paypalConfig.currency}`}
  options={{
    clientId: paypalConfig.clientId,
    currency: paypalConfig.currency,
    intent: 'capture',
  }}
>
  <PayPalButtons
    key={`${user.uid}:${selectedPlan}:${selectedPrice}`}
    createOrder={() => createOrder(user.uid)}
    onApprove={(data) => onApprove(user.uid, data.orderID)}
    onError={(err) => {
      console.error('PayPal checkout error:', err);
      setPaymentError('PayPal could not complete checkout. Check payment status before retrying.');
    }}
    onCancel={() => toast({ title: 'Payment Cancelled' })}
    style={{ layout: 'vertical', borderRadius: 12, color: 'gold', label: 'pay', height: 48 }}
  />
</PayPalScriptProvider>
```

Why the keys matter:

- Provider key changes if environment, Client ID, or currency changes.
- Buttons key changes when the user, plan, or price changes. This forces a fresh button instance so stale order callbacks cannot reuse the previous plan/price.

### 12.3 Create order callback

```ts
const createOrder = async (uid: string) => {
  const res = await checkoutPost(auth, uid, '/api/paypal/create-order', {
    price: selectedPrice,
    plan: selectedPlan,
  });
  const data = await res.json().catch(() => ({}));
  const orderId = data.orderId || data.id;
  if (!res.ok || !orderId) throw new Error(data.error || 'Failed to initialize PayPal order.');
  return orderId;
};
```

`checkoutPost` in `src/lib/auth-fetch.ts`:

- Waits for `auth.authStateReady()`.
- Ensures `auth.currentUser.uid` still equals the `uid` captured when the buttons rendered.
- Sends `Authorization: Bearer <Firebase ID token>`.
- Retries **once** with a refreshed token only when the server returned `401` (meaning the request was rejected before any payment action).
- Does not retry `5xx` or network errors.

### 12.4 Capture callback

```ts
const onApprove = async (uid: string, orderId: string) => {
  setPaymentError('');
  setIsCapturing(true);
  try {
    const res = await checkoutPost(auth, uid, '/api/paypal/capture-order', { orderId });
    const result = await res.json().catch(() => ({}));
    if (!res.ok || !result.success) {
      throw new Error(result.error || 'Failed to capture payment with PayPal.');
    }
    toast({ title: 'Subscription Activated!' });
    setTimeout(() => { router.push('/mateplus'); router.refresh(); }, 800);
  } catch (error) {
    setPaymentError('Check your payment status before retrying.');
  } finally {
    setIsCapturing(false);
  }
};
```

### 12.5 Displaying the price

- Client price comes from `public_settings/general`:
  - `matePlusPrice` (default `9.99`)
  - `matePlusDiscountEnabled` + `matePlusDiscountPrice` (discount must be `> 0` and `< regular`)
- Yearly display price = `Number((monthlyPrice * 12).toFixed(2))`.
- The server computes the same value and rejects any mismatch with `409 Price changed. Refresh checkout.`
- Setting a plan via URL: `/subscription?plan=yearly` preselects yearly.
- Supported display currency symbols in this UI: EUR, USD, BGN, GBP, CAD, AUD. Prices are **not** converted; the numeric price is charged in the configured currency. Choose a price that matches the currency.

---

## 13. Step 11 — Expire access when a pass ends

File: `src/app/api/cron/check-subscriptions/route.ts`

Schedule: `vercel.json` runs `GET /api/cron/check-subscriptions` daily at `00:00 UTC`.

Configuration:

- Set `CRON_SECRET` in production.
- Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` automatically.
- Other hosts must call the endpoint daily with that header.
- Admins can also trigger it with an authenticated `POST` (used by the admin UI).

The job:

1. Finds users with `roleId == "mate+"` or `isMatePlus == true` whose `subscriptionEndDate` is in the past.
2. Skips admins, moderators, and `subscriptionStatus == "lifetime"`, and skips missing/invalid dates.
3. Sets:
   ```ts
   roleId: 'user',
   isMatePlus: false,
   subscriptionStatus: 'expired',
   ```
   and updates `public_profiles/{uid}` to `user`.
4. Marks expired `subscriptions` rows with `status: 'expired'`.

Because the job checks the **user's** current `subscriptionEndDate`, a renewal that extended the date will not be wrongly downgraded by an old subscription row.

---

## 14. Step 12 — Test the integration before going live

### 14.1 Automated tests in this repository

```bash
npx vitest run tests/checkout.test.ts tests/subscriptions.test.ts
npm test
npm run typecheck
npm run lint
npm run build
```

What the existing tests cover:

- `tests/checkout.test.ts`
  - Checkout is bound to the signed-in customer.
  - Captured amount and currency are checked before activation.
  - Only a completed capture activates access.
  - Annual orders use the server-recorded 12-month duration.
  - A webhook can reconcile a completed order without initiating a charge.
- `tests/subscriptions.test.ts`
  - Create-order authentication and pricing, including yearly = 12× and stale-price rejection.
  - Admin PayPal connection test permissions and secret non-disclosure.
  - `checkoutPost` waits for auth restoration, refreshes once on `401`, and does not replay failed captures.
  - Expiry job behavior.

### 14.2 Manual sandbox test

1. Set `PAYPAL_ENVIRONMENT=sandbox` and use **sandbox** Client ID, Secret, and Webhook ID.
2. Start the app and sign in with a normal (non-anonymous) account.
3. Open the subscription page. Confirm the PayPal buttons render.
4. Click PayPal, log in with a **Personal sandbox buyer** account, and approve.
5. Confirm:
   - The UI shows success.
   - `checkout/{orderId}` exists with the correct uid/cents/currency/plan/duration.
   - `payments/{captureId}` exists with `status: "succeeded"`, `gateway: "paypal"`, correct `amountCents`, `durationMonths`.
   - `users/{uid}` has `roleId: "mate+"`, `isMatePlus: true`, and the expected `subscriptionEndDate` (stacked onto any future end date).
   - `subscriptions` has a new active row.
   - `public_profiles/{uid}.roleId` is updated.
6. Test cancellation: close the PayPal window before approval — no capture, no access change.
7. Test yearly: confirm 12 months are added and the price is 12× the active monthly price.
8. Test duplicate/replay: webhook and browser capture both calling settlement must extend access only once.
9. Test error paths: unauthenticated user gets `401`, stale price gets `409`, amount/currency tampering fails.
10. Test webhook locally using a public tunnel:
    ```text
    https://<tunnel-host>/api/paypal/webhook
    ```
    Subscribe to `PAYMENT.CAPTURE.COMPLETED` and paste the sandbox Webhook ID into config. Check the server log for verification success.

Do not test live with real money unless you are ready to refund and reconcile manually.

---

## 15. Step 13 — Go live checklist

- [ ] PayPal Business account is verified and able to receive payments in your currency.
- [ ] Live PayPal REST app created; live Client ID and Secret saved **server-side only**.
- [ ] Live webhook created for `https://YOUR_DOMAIN.com/api/paypal/webhook` with event `PAYMENT.CAPTURE.COMPLETED`; live Webhook ID saved.
- [ ] `PAYPAL_ENVIRONMENT=live` (or admin setting set to Live).
- [ ] Firestore rules deployed (`firebase deploy --only firestore:rules` or your normal pipeline).
- [ ] `public_settings/general` contains only public pricing; no PayPal secret.
- [ ] App redeployed so `/api/paypal/config` returns the live Client ID.
- [ ] Admin **Test connection** succeeds against live credentials (creates no order).
- [ ] `CRON_SECRET` is set and the expiry cron is scheduled.
- [ ] Test with a small live transaction if acceptable, then verify payment/access records and refund through PayPal if needed.
- [ ] Never mix sandbox Client ID/Secret with live webhook ID or vice versa.

---

## 16. Step 14 — Port it to another project

Use this adaptation checklist. The logic is portable; names and entitlement fields are project-specific.

### 16.1 Files to copy/adapt

| TechMate file | What to change |
|---|---|
| `src/lib/paypal.ts` | Collection names, plan description/brand name, user entitlement fields, email/role logic |
| `src/lib/checkout.ts` | `checkout` collection, `settle()` signature/entitlement call |
| `src/lib/mate-plus-plans.ts` | Plan names, durations, yearly calculation |
| `src/lib/checkout-user.ts` + `src/lib/request-user.ts` | Replace with your auth middleware/guard; keep UID binding and non-anonymous check |
| `src/lib/auth-fetch.ts` | Your auth client and token retrieval |
| `src/app/api/paypal/create-order/route.ts` | Your price source/admin pricing, currency, quota |
| `src/app/api/paypal/capture-order/route.ts` | Your authenticated settle call |
| `src/app/api/paypal/webhook/route.ts` | Usually copy as-is; change collection logic only in `settle` |
| `src/app/api/paypal/config/route.ts` | Copy pattern; return only public fields |
| `src/app/api/admin/test-paypal/route.ts` | Your admin auth |
| `src/app/subscription/page.tsx` (PayPal part) | Extract the PayPal buttons/flow or reuse the callbacks |
| `firestore.rules` | Your collection names and entitlement protection |
| `tests/checkout.test.ts`, `tests/subscriptions.test.ts` | Adapt fixtures; keep the same security assertions |

### 16.2 Mapping table

Decide these values before writing code:

| Concept | TechMate value | Your project |
|---|---|---|
| Config doc | `app_settings/general` | `...` |
| Public pricing doc | `public_settings/general` | `...` |
| Pending order collection | `checkout/{orderId}` | `...` |
| Payment record key | `payments/{captureId}` | `...` |
| User collection | `users/{uid}` | `...` |
| Entitlement field | `subscriptionEndDate` + `roleId` / `isMatePlus` | `...` |
| Pass history collection | `subscriptions/{autoId}` | `...` |
| Gateway label | `paypal` | `...` |
| Plans | monthly = 1 month, yearly = 12 months | `...` |
| Currency | `EUR` default | `...` |
| Routes | `/api/paypal/*` | `/api/paypal/*` (or your prefix) |

### 16.3 Minimum secure flow to reproduce

1. Client asks server to create an order with only `{ plan }` or `{ price, plan }`.
2. Server computes the price from its own database/config, creates the PayPal order, stores `checkout/{orderId}` with `uid`, amount, currency, plan, duration.
3. Client renders PayPal buttons; approval returns `orderID`.
4. Client calls server capture endpoint with `orderID` + auth token.
5. Server loads checkout doc, fetches PayPal order, checks ownership/amount/currency, captures if `APPROVED`, checks `COMPLETED`, then activates idempotently by `captureId`.
6. Webhook verifies signature and calls the same settlement for `PAYMENT.CAPTURE.COMPLETED`.
7. Add expiry job and test idempotency, tampering, and unauthenticated access.

If your project only needs simple digital access and does not need both monthly/yearly passes, you can simplify the plan fields, but **do not remove** server-side price computation, checkout binding, capture verification, idempotency, or webhook signature verification.

---

## 17. Security rules you must not skip

1. **Never trust the browser for price, duration, or user ID.**
   - Server computes price, stores duration in `checkout`, derives `uid` from the verified Firebase token.
2. **Never activate access from `onApprove` alone.**
   - `onApprove` only triggers a server endpoint; the server fetches and verifies the PayPal order.
3. **Always bind the order to the user.**
   - `checkout.uid` is checked against the authenticated user; PayPal `custom_id` is checked against `checkout.uid`.
4. **Always verify amount and currency.**
   - Compare in integer cents, not floating point.
5. **Only treat `COMPLETED` captures with a real capture ID as paid.**
6. **Use the capture ID as an idempotency key.**
   - Firestore transaction checks `payments/{captureId}` before extending access.
7. **Verify webhook signatures.**
   - Never parse and act on a webhook body without calling PayPal's verification endpoint.
8. **Do not allow client writes to entitlement or payment collections.**
   - `users` self-edits must exclude role/expiry fields; `payments`/`subscriptions`/`checkout`/`quotas` must not be writable by users.
9. **Keep secrets out of the browser and Git.**
   - No `NEXT_PUBLIC_` secret variables. Add `.env*` to `.gitignore`.
10. **Reject anonymous sessions** for payments if your app supports anonymous auth.
11. **Rate-limit order creation** to prevent spam and abuse.
12. **Keep sandbox and live isolated.**
    - Separate credentials and separate webhook IDs.
13. **Use HTTPS in production.**
    - Required for PayPal return/webhook and secure cookies/tokens.
14. **Check Content Security Policy if you add one.**
    - The PayPal JS SDK loads scripts/frames from PayPal domains; a strict CSP must allow them (this project currently does not block them).

---

## 18. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `PayPal is currently unavailable` on checkout page | `/api/paypal/config` failed or returned 503 | Set Client ID in Firestore or `PAYPAL_CLIENT_ID`; redeploy/restart |
| `PayPal Client ID or Secret Key is not configured` | Missing credentials | Check admin settings and env vars; remember Firestore overrides env |
| PayPal authentication error (401/403) | Wrong Client ID/secret or sandbox/live mismatch | Confirm both credentials belong to the selected environment; run admin Test connection |
| `Price changed. Refresh checkout.` (409) | Admin changed price/discount after page load, or stale tab | Refresh page; server is correctly rejecting the old price |
| `Too many checkout attempts` (429) | More than 5 create-order calls in a minute | Wait a minute; check for retry loops |
| `Your session expired` (401) | Missing/expired Firebase token or anonymous user | Sign in with a real account; client refreshes token once |
| Capture returns 409 `Activation unconfirmed` | Payment not completed, verification failed, DB error, or webhook race | Check server logs, PayPal order status, `checkout`/`payments` docs; do not ask user to repay blindly |
| PayPal buttons never appear | Config not loaded, Client ID invalid, currency unsupported, script blocked | Check `/api/paypal/config` response, browser console/network, currency, adblock/CSP |
| Webhook returns 503 | `webhookId` not configured for current environment | Save matching Webhook ID in admin settings or env |
| Webhook returns 400 | PayPal signature headers missing | Ensure request reaches route unchanged; don't proxy/strip `paypal-*` headers |
| Webhook returns 403 | Signature verification failed | Wrong environment/webhook ID or modified payload; create separate sandbox/live webhooks |
| Webhook returns 409 | `settle()` returned false (missing checkout, amount/currency mismatch, not completed, DB error) | Inspect server logs and the order in PayPal; missing checkout records cannot be auto-created by design |
| Paid but access not granted | Browser closed before capture, webhook disabled/failed, or DB error | Check PayPal capture state, webhook deliveries, server logs; reconcile using webhook or admin support path |
| User has access after expiry | Expiry cron not running or no `CRON_SECRET` | Verify `vercel.json` cron, `CRON_SECRET`, and `GET /api/cron/check-subscriptions` logs |
| Pass duration is wrong | `checkout.durationMonths` missing/incorrect or wrong plan | Fix plan/duration mapping; existing data can be corrected in Firestore after verifying payment |

---

## 19. File reference map

### Server/config

- `src/lib/paypal.ts` — config loading, OAuth token, order create/get/capture, activation transaction
- `src/lib/checkout.ts` — checkout lookup, verification, capture, `settle()`
- `src/lib/mate-plus-plans.ts` — plan duration normalization and annual price helper
- `src/lib/checkout-user.ts` — authenticated non-anonymous checkout user guard
- `src/lib/request-user.ts` — Firebase token verification, admin guard, rate-limit quota
- `src/lib/subscription-expiry.ts` — expiry checks used by cron/admin job

### API routes

- `src/app/api/paypal/config/route.ts` — public client-safe config
- `src/app/api/paypal/create-order/route.ts` — authenticated server-side order creation
- `src/app/api/paypal/capture-order/route.ts` — authenticated capture + settle
- `src/app/api/paypal/webhook/route.ts` — signature-verified PayPal webhook
- `src/app/api/admin/test-paypal/route.ts` — admin-only credential connectivity test
- `src/app/api/cron/check-subscriptions/route.ts` — daily expiry job

### Client

- `src/lib/auth-fetch.ts` — authenticated fetch for checkout callbacks
- `src/app/subscription/page.tsx` — pricing UI, PayPal config loading, PayPal buttons, plan selection
- `src/app/admin/settings/page.tsx` — admin PayPal configuration form and test button
- `firestore.rules` — Firestore access control
- `next.config.mjs` — security headers (no CSP currently blocking PayPal)
- `vercel.json` — daily expiry cron

### Tests

- `tests/checkout.test.ts` — settle/verification/activation/idempotency behavior
- `tests/subscriptions.test.ts` — create-order auth/pricing, admin test route, auth retry, expiry job
- `tests/ui.spec.ts` — unauthenticated checkout endpoints return 401 before writes
