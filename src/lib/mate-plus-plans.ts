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
