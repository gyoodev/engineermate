export function paymentAmountCents(payment: {
  amountCents?: unknown;
  amountValue?: unknown;
  amount?: unknown;
}) {
  const explicit = Number(payment.amountCents);
  if (Number.isFinite(explicit)) return Math.round(explicit);

  const value = Number(payment.amountValue);
  if (Number.isFinite(value)) return Math.round(value * 100);

  const legacy = Number(payment.amount);
  if (!Number.isFinite(legacy)) return 0;

  // Older records stored cents in `amount`, while manual legacy records may
  // contain the decimal amount. Keep those records readable until migrated.
  return Math.round(Math.abs(legacy) > 100 ? legacy : legacy * 100);
}

export function formatPaymentAmount(
  payment: {
    amountCents?: unknown;
    amountValue?: unknown;
    amount?: unknown;
    currency?: unknown;
  },
) {
  if (payment.amountCents === null && payment.currency === null) return "—";
  const currency = String(payment.currency || "EUR").toUpperCase();
  const amount = paymentAmountCents(payment) / 100;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
