type Plan = {
  roleId?: string;
  isMatePlus?: boolean;
  subscriptionStatus?: string;
  subscriptionEndDate?: unknown;
};

export function isDue(value: unknown, now: number) {
  if (value == null) return false;
  let time: number;
  if (value instanceof Date) time = value.getTime();
  else if (typeof value === "string") time = Date.parse(value);
  else if (
    typeof value === "object" &&
    "seconds" in value &&
    typeof value.seconds === "number"
  ) {
    const nanos =
      "nanoseconds" in value && typeof value.nanoseconds === "number"
        ? value.nanoseconds
        : 0;
    time = value.seconds * 1000 + nanos / 1e6;
  } else return false;
  return Number.isFinite(time) && time <= now;
}

export function shouldDowngrade(plan: Plan, now: number) {
  if (
    plan.roleId === "admin" ||
    plan.roleId === "moderator" ||
    plan.subscriptionStatus === "lifetime"
  )
    return false;
  return (
    (plan.roleId === "mate+" || plan.isMatePlus === true) &&
    isDue(plan.subscriptionEndDate, now)
  );
}
