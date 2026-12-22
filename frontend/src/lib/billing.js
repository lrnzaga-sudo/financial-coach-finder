import { planPrice, tierRank } from "./plans.js";

const round2 = (n) => Math.round(n * 100) / 100;
const stepOf = (interval) => (interval === "year" ? 12 : 1);

/** Adds calendar months without overflowing short months (Jan 31 + 1 month = Feb 28). */
export function addMonths(ms, n) {
  const d = new Date(ms);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime();
}

export const renewalDate = (from, interval) => addMonths(from, stepOf(interval));

/** Applies due renewals and scheduled changes. Returns the live subscription, or null when on Free. */
export function settle(sub, now = Date.now()) {
  if (!sub) return null;
  let s = { ...sub };
  let end = renewalDate(s.periodStart, s.interval);

  if (s.cancelAtPeriodEnd) return now >= end ? null : s;

  if (s.pending && now >= end) {
    s = { ...s, tier: s.pending.tier, interval: s.pending.interval, periodStart: end, pending: null };
    end = renewalDate(s.periodStart, s.interval);
  }
  while (now >= end) {
    s = { ...s, periodStart: end };
    end = renewalDate(s.periodStart, s.interval);
  }
  return s;
}

export const FREE = {
  tier: "free",
  interval: null,
  status: "none",
  periodStart: null,
  periodEnd: null,
  renewsAt: null,
  cancelAtPeriodEnd: false,
  pending: null,
};

/** Read-only view of a stored subscription at time `now`. */
export function resolveSub(sub, now = Date.now()) {
  const s = settle(sub, now);
  if (!s) return sub ? { ...FREE, status: "ended" } : FREE;
  const periodEnd = renewalDate(s.periodStart, s.interval);
  return {
    tier: s.tier,
    interval: s.interval,
    status: s.cancelAtPeriodEnd ? "canceling" : "active",
    periodStart: s.periodStart,
    periodEnd,
    renewsAt: s.cancelAtPeriodEnd ? null : periodEnd,
    cancelAtPeriodEnd: s.cancelAtPeriodEnd,
    pending: s.pending ?? null,
  };
}

/**
 * What happens if `current` (a resolveSub view) moves to tier/interval.
 * kind: new | upgrade (immediate, prorated) | downgrade (at renewal) | resume | same
 */
export function quoteChange(current, tier, interval, now = Date.now()) {
  const price = planPrice(tier, interval);
  if (current.tier === "free") return { kind: "new", price, credit: 0, dueToday: price, effectiveAt: now };

  if (current.tier === tier && current.interval === interval) {
    return { kind: current.cancelAtPeriodEnd ? "resume" : "same", price, credit: 0, dueToday: 0, effectiveAt: now };
  }

  const upgrade =
    tierRank(tier) > tierRank(current.tier) ||
    (tier === current.tier && interval === "year" && current.interval === "month");

  if (upgrade) {
    const total = current.periodEnd - current.periodStart;
    const unused = Math.max(0, current.periodEnd - now) / total;
    const credit = round2(planPrice(current.tier, current.interval) * unused);
    return { kind: "upgrade", price, credit, dueToday: Math.max(0, round2(price - credit)), effectiveAt: now };
  }
  return { kind: "downgrade", price, credit: 0, dueToday: 0, effectiveAt: current.periodEnd };
}