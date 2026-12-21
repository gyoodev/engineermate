export type ToolPlan = 'free' | 'mate+';

export function isToolPlan(value: unknown): value is ToolPlan {
  return value === 'free' || value === 'mate+';
}

// Documents written before plan selection have no requiredPlan field.
export function resolvePlan(value: unknown, fallback: ToolPlan): ToolPlan {
  if (value === undefined) return fallback;
  return isToolPlan(value) ? value : 'mate+';
}

type Profile = {
  roleId?: string;
  isMatePlus?: boolean;
  subscriptionEndDate?: unknown;
};

export function subscriptionExpiry(value: unknown) {
  if (value == null) return Infinity;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') return Date.parse(value);
  if (typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') {
    return value.seconds * 1000;
  }
  return NaN;
}

export function hasMatePlus(profile: Profile | null | undefined, now = Date.now()) {
  if (!profile) return false;
  if (profile.roleId === 'admin' || profile.roleId === 'moderator') return true;
  return (profile.roleId === 'mate+' || profile.isMatePlus === true) &&
    now < subscriptionExpiry(profile.subscriptionEndDate);
}
