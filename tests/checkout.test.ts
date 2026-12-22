import { beforeEach, expect, it, vi } from "vitest";
import { settle } from "../src/lib/checkout";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  capture: vi.fn(),
  activate: vi.fn(),
  order: { uid: "customer", cents: 999 } as { uid: string; cents: number; plan?: string; durationMonths?: number },
}));
vi.mock("@/firebase/admin", () => ({
  adminDb: {
    collection: () => ({
      doc: () => ({
        get: async () => ({ data: () => mocks.order }),
      }),
    }),
  },
}));
vi.mock("../src/lib/paypal", () => ({
  getPayPalOrderOnServer: mocks.read,
  capturePayPalOrderOnServer: mocks.capture,
  activateUserMatePlus: mocks.activate,
}));

const payment = {
  orderId: "ORDER12345",
  userId: "customer",
  currency: "EUR",
  amount: "9.99",
  status: "APPROVED",
};
const completed = { ...payment, status: "COMPLETED", captureId: "CAPTURE123" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.order = { uid: "customer", cents: 999 };
  mocks.read.mockResolvedValue(payment);
  mocks.capture.mockResolvedValue(completed);
});
it("binds checkout to the signed-in customer", async () => {
  expect(await settle(payment.orderId, "another")).toBe(false);
  expect(mocks.read).not.toHaveBeenCalled();
});
it("checks the captured amount before activating", async () => {
  mocks.capture.mockResolvedValue({ ...completed, amount: "1.00" });
  expect(await settle(payment.orderId, "customer")).toBe(false);
  expect(mocks.activate).not.toHaveBeenCalled();
});
it("checks the order currency before capture", async () => {
  mocks.read.mockResolvedValue({ ...payment, currency: "USD" });
  expect(await settle(payment.orderId, "customer")).toBe(false);
  expect(mocks.capture).not.toHaveBeenCalled();
});
it("activates only a completed capture", async () => {
  expect(await settle(payment.orderId, "customer")).toBe(true);
  expect(mocks.activate).toHaveBeenCalledWith(
    expect.objectContaining({ captureId: completed.captureId, userId: "customer", durationMonths: 1 }),
  );
});
it("uses the server-recorded pass duration for an annual PayPal order", async () => {
  mocks.order = { uid: "customer", cents: 11988, plan: "yearly", durationMonths: 12 };
  const annual = { ...payment, amount: "119.88" };
  const annualCompleted = { ...annual, status: "COMPLETED", captureId: "CAPTURE123" };
  mocks.read.mockResolvedValue(annual);
  mocks.capture.mockResolvedValue(annualCompleted);
  expect(await settle(payment.orderId, "customer")).toBe(true);
  expect(mocks.activate).toHaveBeenCalledWith(
    expect.objectContaining({ captureId: "CAPTURE123", userId: "customer", durationMonths: 12 }),
  );
});
it("a webhook can reconcile a completed order without initiating a charge", async () => {
  expect(await settle(payment.orderId)).toBe(false);
  mocks.read.mockResolvedValue(completed);
  expect(await settle(payment.orderId)).toBe(true);
  expect(mocks.capture).not.toHaveBeenCalled();
});
