import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Auth } from "firebase/auth";
import { checkoutPost } from "../src/lib/auth-fetch";
import { checkoutUser } from "../src/lib/checkout-user";
import { shouldDowngrade } from "../src/lib/subscription-expiry";
import { requireEnabledTool } from "../src/lib/tool-availability-server";
import { GET, POST } from "../src/app/api/cron/check-subscriptions/route";
import { POST as createOrder } from "../src/app/api/paypal/create-order/route";
import { POST as testPayPal } from "../src/app/api/admin/test-paypal/route";
import { POST as restore } from "../src/app/api/admin/restore-access/route";

const mock = vi.hoisted(() => ({
  verify: vi.fn(),
  getUser:vi.fn(),
  setClaims:vi.fn(),
  transaction: vi.fn(),
  collection: vi.fn(),
  create: vi.fn(),
  order: vi.fn(),
  config: vi.fn(),
  connect: vi.fn(),
  settings: vi.fn(),
}));
vi.mock("@/firebase/admin", () => ({
  adminAuth: { verifyIdToken: mock.verify,getUser:mock.getUser,setCustomUserClaims:mock.setClaims },
  adminDb: {
    runTransaction: mock.transaction,
    collection: mock.collection,
    doc: () => ({
      get: async () => ({
        data: () => mock.settings() || { matePlusPrice: 9.99 },
      }),
    }),
  },
}));
vi.mock("@/lib/paypal", () => ({
  createPayPalOrderOnServer: mock.order,
  getPayPalConfig: mock.config,
  authenticatePayPal: mock.connect,
}));
const request = () =>
  new Request("https://example.org/api/paypal/create-order", {
    method: "POST",
    headers: { authorization: "Bearer session" },
    body: JSON.stringify({ price: 9.99 }),
  });
const endpoint = "/api/paypal/create-order";
it("checks plan, disabled state and verified account on AI actions", async () => {
  const settings: Record<string, unknown> = {};
  const profile = { roleId: "user", subscriptionEndDate: new Date(0) };
  mock.collection.mockImplementation((name: string) => ({
    doc: () => ({ get: async () => name === "calculator_settings"
      ? { get: (field: string) => settings[field] }
      : { data: () => profile } }),
  }));
  mock.verify.mockResolvedValue({ uid: "caller" });
  await expect(requireEnabledTool("part-recognizer")).rejects.toThrow();
  await expect(requireEnabledTool("predictive-maintenance", "token")).rejects.toThrow();
  expect(mock.verify).toHaveBeenCalledWith("token", true);
  profile.roleId = "mate+";
  await expect(requireEnabledTool("part-recognizer", "token")).rejects.toThrow();
  profile.subscriptionEndDate = new Date(Date.now() + 60000);
  await expect(requireEnabledTool("part-recognizer", "token")).resolves.toBeUndefined();
  settings.requiredPlan = "free";
  await expect(requireEnabledTool("predictive-maintenance")).resolves.toBeUndefined();
  settings.enabled = false;
  await expect(requireEnabledTool("predictive-maintenance", "token")).rejects.toThrow();
});
it("only restores a trusted caller with an existing admin profile",async()=>{
  mock.verify.mockResolvedValue({uid:"owner"});
  vi.stubEnv("TRUSTED_ADMINS","other");
  expect((await restore(request())).status).toBe(403);
  expect(mock.collection).not.toHaveBeenCalled();
  vi.stubEnv("TRUSTED_ADMINS","other, owner ");
  const role=vi.fn().mockReturnValueOnce("user").mockReturnValue("admin");
  mock.collection.mockReturnValue({doc:()=>({get:async()=>({get:role})})});
  expect((await restore(request())).status).toBe(403);
  expect(mock.setClaims).not.toHaveBeenCalled();
  mock.getUser.mockResolvedValue({customClaims:{other:true}});
  expect((await restore(request())).status).toBe(204);
  expect(mock.setClaims).toHaveBeenCalledWith("owner",{admin:true,other:true});
});
it("tests saved PayPal settings for administrators without leaking secrets or creating orders", async () => {
  mock.verify
    .mockResolvedValueOnce({ uid: "guest" })
    .mockResolvedValue({ uid: "staff", admin: true });
  mock.collection.mockReturnValue({
    doc: () => ({
      get: async () => ({ exists: true, get: () => "user" }),
    }),
  });
  expect((await testPayPal(request())).status).toBe(403);
  expect(mock.settings).not.toHaveBeenCalled();
  mock.transaction.mockResolvedValue(true);
  mock.collection.mockReturnValue({ doc: () => ({}) });
  mock.config.mockResolvedValue({
    clientId: "saved-id",
    clientSecret: "private",
    environment: "sandbox",
    currency: "EUR",
  });
  mock.settings.mockReturnValue({
    paypalClientId: "saved-id",
    paypalClientSecret: "private",
    paypalEnvironment: "sandbox",
  });
  mock.connect.mockResolvedValue({ token: "secret" });
  expect(await (await testPayPal(request())).json()).toEqual({
    success: true,
    environment: "sandbox",
  });
  expect(mock.connect).toHaveBeenCalledWith({
    clientId: "saved-id",
    clientSecret: "private",
    environment: "sandbox",
    currency: "EUR",
  });
  mock.connect.mockRejectedValue(new Error("sensitive provider details"));
  expect(await (await testPayPal(request())).json()).toEqual({
    code: "gateway",
  });
  expect(mock.order).not.toHaveBeenCalled();
});
it("authorizes administrators from the Firestore profile role without a custom claim", async () => {
  mock.verify.mockResolvedValue({ uid: "owner" });
  mock.transaction.mockResolvedValue(true);
  const profile = (roleId: string) =>
    mock.collection.mockReturnValue({
      doc: () => ({
        get: async () => ({
          exists: true,
          get: (key: string) => (key === "roleId" ? roleId : undefined),
        }),
      }),
    });
  profile("admin");
  mock.config.mockResolvedValue({
    clientId: "saved-id",
    clientSecret: "private",
    environment: "sandbox",
    currency: "EUR",
  });
  mock.settings.mockReturnValue({
    paypalClientId: "saved-id",
    paypalClientSecret: "private",
    paypalEnvironment: "sandbox",
  });
  mock.connect.mockResolvedValue({ token: "secret" });
  const allowed = await testPayPal(request());
  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toEqual({ success: true, environment: "sandbox" });
  profile("user");
  mock.verify.mockResolvedValue({ uid: "member", admin: false });
  expect((await testPayPal(request())).status).toBe(403);
});
function authFixture() {
  const active = {
    uid: "customer",
    getIdToken: vi.fn(async (refresh: boolean) =>
      refresh ? "fresh" : "initial",
    ),
  };
  const auth = {
    currentUser: null as typeof active | null,
    authStateReady: async () => {
      auth.currentUser = active;
    },
  };
  return { auth: auth as unknown as Auth, active };
}
beforeEach(() => {
  vi.resetAllMocks();
  mock.config.mockResolvedValue({ currency: "EUR" });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("waits for Firebase restoration and retries a rejected session once with a fresh token", async () => {
  const { auth, active } = authFixture();
  const send = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(new Response());
  vi.stubGlobal("fetch", send);
  expect(
    (await checkoutPost(auth, "customer", endpoint, { price: 9.99 })).status,
  ).toBe(200);
  expect(active.getIdToken.mock.calls).toEqual([[false], [true]]);
  expect(send.mock.calls[1][1].headers.Authorization).toBe("Bearer fresh");
});
it("does not replay a failed capture or submit under a different account", async () => {
  const { auth } = authFixture();
  const send = vi.fn().mockResolvedValue(new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", send);
  await checkoutPost(auth, "customer", "/api/paypal/capture-order", {
    orderId: "order",
  });
  await expect(
    checkoutPost(auth, "another", endpoint, { price: 9.99 }),
  ).rejects.toThrow("account changed");
  expect(send).toHaveBeenCalledTimes(1);
});
it("creates an order for a verified customer without an email claim", async () => {
  mock.verify.mockResolvedValue({
    uid: "customer",
    firebase: { sign_in_provider: "phone" },
  });
  mock.transaction.mockResolvedValue(true);
  mock.collection.mockReturnValue({ doc: () => ({ create: mock.create }) });
  mock.order.mockResolvedValue({ orderId: "ORDER12345" });
  expect((await createOrder(request())).status).toBe(200);
  expect(mock.verify).toHaveBeenCalledWith("session", true);
  expect(mock.create).toHaveBeenCalledWith({
    security: expect.objectContaining({ platform: 'web' }),
    uid: "customer",
    cents: 999,
    currency: "EUR",
    plan: "monthly",
    durationMonths: 1,
  });
});
it("charges twelve times the current website price for a yearly pass and records its duration", async () => {
  mock.verify.mockResolvedValue({ uid: "customer" });
  mock.transaction.mockResolvedValue(true);
  mock.settings.mockReturnValue({ matePlusPrice: 10 });
  mock.collection.mockReturnValue({ doc: () => ({ create: mock.create }) });
  mock.order.mockResolvedValue({ orderId: "ORDER12345" });
  const annualRequest = new Request("https://example.org/api/paypal/create-order", {
    method: "POST",
    headers: { authorization: "Bearer session" },
    body: JSON.stringify({ price: 120, plan: "yearly" }),
  });
  expect((await createOrder(annualRequest)).status).toBe(200);
  expect(mock.order).toHaveBeenCalledWith(expect.objectContaining({ price: 120, plan: "yearly" }));
  expect(mock.create).toHaveBeenCalledWith({
    security: expect.objectContaining({ platform: 'web' }),
    uid: "customer",
    cents: 12000,
    currency: "EUR",
    plan: "yearly",
    durationMonths: 12,
  });
});
it("rejects a stale annual price before creating a PayPal order", async () => {
  mock.verify.mockResolvedValue({ uid: "customer" });
  mock.transaction.mockResolvedValue(true);
  mock.settings.mockReturnValue({ matePlusPrice: 10 });
  mock.order.mockResolvedValue({ orderId: "ORDER12345" });
  const staleRequest = new Request("https://example.org/api/paypal/create-order", {
    method: "POST",
    headers: { authorization: "Bearer session" },
    body: JSON.stringify({ price: 100, plan: "yearly" }),
  });
  expect((await createOrder(staleRequest)).status).toBe(409);
  expect(mock.order).not.toHaveBeenCalled();
});
it("distinguishes revoked sessions from unavailable Firebase credentials", async () => {
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_API_KEY", "");
  vi.stubEnv("FIREBASE_AUTH_API_KEY", "");
  mock.verify
    .mockRejectedValueOnce({ code: "auth/id-token-revoked" })
    .mockRejectedValueOnce({ code: "auth/insufficient-permission" });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    expect(await checkoutUser(request())).toMatchObject({ status: 401 });
    expect(await checkoutUser(request())).toMatchObject({ status: 503 });
  } finally {
    log.mockRestore();
  }
});

it.each([
  [{ localId: "customer", validSince: "100" }, true],
  [{ localId: "customer", validSince: "101" }, false],
  [{ localId: "customer", validSince: "100", disabled: true }, false],
  [{ localId: "other", validSince: "100" }, false],
])(
  "checks account state when the admin revocation API is unavailable: %j",
  async (record, valid) => {
    vi.stubEnv("FIREBASE_AUTH_API_KEY", "test-only");
    mock.verify
      .mockRejectedValueOnce({ code: "auth/insufficient-permission" })
      .mockResolvedValueOnce({ uid: "customer", auth_time: 100 });
    const lookup = vi
      .fn()
      .mockResolvedValue(Response.json({ users: [record] }));
    vi.stubGlobal("fetch", lookup);
    expect(await checkoutUser(request())).toMatchObject(
      valid ? { uid: "customer" } : { status: 401 },
    );
    expect(mock.verify).toHaveBeenLastCalledWith("session");
    expect(lookup).toHaveBeenCalledWith(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup",
      expect.objectContaining({ body: JSON.stringify({ idToken: "session" }) }),
    );
  },
);

it("protects the daily endpoint and the manual button", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await GET(request())).status).toBe(401);
  vi.stubEnv("CRON_SECRET", "other");
  expect((await GET(request())).status).toBe(401);
  mock.verify.mockResolvedValue({ uid: "customer" });
  mock.collection.mockReturnValue({
    doc: () => ({
      get: async () => ({ exists: true, get: () => "user" }),
    }),
  });
  expect((await POST(request())).status).toBe(403);
  expect(mock.transaction).not.toHaveBeenCalled();
});
it("skips staff, renewed plans, lifetime grants and invalid expiry dates", () => {
  const plan = {
    roleId: "mate+",
    isMatePlus: true,
    subscriptionEndDate: { seconds: 10 },
  };
  expect(shouldDowngrade(plan, 10000)).toBe(true);
  expect(shouldDowngrade(plan, 9999)).toBe(false);
  for (const roleId of ["admin", "moderator"])
    expect(shouldDowngrade({ ...plan, roleId }, 11000)).toBe(false);
  for (const subscriptionEndDate of [
    null,
    undefined,
    "invalid",
    new Date(20000),
  ])
    expect(shouldDowngrade({ ...plan, subscriptionEndDate }, 11000)).toBe(
      false,
    );
  expect(
    shouldDowngrade({ ...plan, subscriptionStatus: "lifetime" }, 11000),
  ).toBe(false);
});
it("expires multiple pages of accounts and updates public badges and subscription records", async () => {
  vi.stubEnv("CRON_SECRET", "session");
  const tx = { get: vi.fn(), update: vi.fn(), set: vi.fn() };
  const row = (id: number) => ({
    id: String(id),
    ref: `users/${id}`,
    data: () => ({ roleId: "mate+", subscriptionEndDate: new Date(1) }),
  });
  const query = {
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    startAfter: vi.fn().mockReturnThis(),
    doc: (id: string) => `public_profiles/${id}`,
  };
  mock.collection.mockReturnValue(query);
  mock.transaction.mockImplementation((fn) => fn(tx));
  tx.get
    .mockResolvedValueOnce({
      size: 100,
      docs: Array.from({ length: 100 }, (_, i) => row(i)),
    })
    .mockResolvedValueOnce({ size: 1, docs: [row(100)] })
    .mockResolvedValueOnce({
      size: 1,
      docs: [{ ref: "subscriptions/a", get: () => new Date(1) }],
    });
  const res = await GET(request());
  expect(await res.json()).toMatchObject({
    revertedUsersCount: 101,
    expiredSubscriptionsUpdated: 1,
  });
  expect(query.startAfter).toHaveBeenCalledWith("99");
  expect(tx.update).toHaveBeenCalledWith(
    "users/100",
    expect.objectContaining({
      roleId: "user",
      isMatePlus: false,
      subscriptionStatus: "expired",
    }),
  );
  expect(tx.set).toHaveBeenCalledWith(
    "public_profiles/100",
    { roleId: "user" },
    { merge: true },
  );
});
