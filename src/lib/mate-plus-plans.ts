export type MatePlusPlan = 'monthly' | 'yearly';

export const matePlusDurationMonths: Record<MatePlusPlan, number> = {
  monthly: 1,
  yearly: 12,
};

export function normalizeMatePlusPlan(value: unknown): MatePlusPlan {
  return value === 'yearly' ? 'yearly' : 'monthly';
}

export function annualMatePlusPrice(monthlyPrice: number) {
  return Number((monthlyPrice * matePlusDurationMonths.yearly).toFixed(2));
}

export function matePlusPrices(settings?: {
  matePlusPrice?: unknown;
  matePlusDiscountEnabled?: unknown;
  matePlusDiscountPrice?: unknown;
} | null) {
  const regular = settings?.matePlusPrice;
  if (typeof regular !== 'number' || !Number.isFinite(regular) || regular <= 0) return null;
  const discount = settings?.matePlusDiscountPrice;
  const monthly = settings?.matePlusDiscountEnabled === true && typeof discount === 'number'
    && discount > 0 && discount < regular ? discount : regular;
  return { regular, monthly, yearly: annualMatePlusPrice(monthly) };
}
