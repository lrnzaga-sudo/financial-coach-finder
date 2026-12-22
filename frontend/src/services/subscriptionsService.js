/* Coach subscriptions (mock, browser-only). No card data is collected or stored: payment is
   simulated. A real backend must create charges with a payment provider, confirm them with
   webhooks, and never trust a plan sent by the client. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { resolveSub, settle, quoteChange, renewalDate } from "../lib/billing.js";
import { PLANS, TIERS, INTERVALS } from "../lib/plans.js";
import { formatMoney } from "../lib/policy.js";
import { formatDate } from "../lib/format.js";
import { queueEmail } from "./notificationsService.js";

const load = () => {
  const stored = read("subscriptions", null);
  return {
    subs: stored?.subs && typeof stored.subs === "object" && !Array.isArray(stored.subs) ? stored.subs : {},
    invoices: Array.isArray(stored?.invoices) ? stored.invoices : [],
  };
};

let state = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  state = next;
  write("subscriptions", state);
  emit();
}

onExternalChange((key) => {
  if (key === "subscriptions") {
    state = load();
    emit();
  }
});

export const getState = () => state;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const fail = (message) => new Error(message);
const label = (tier, interval) => `${PLANS[tier].name} (${interval === "year" ? "yearly" : "monthly"})`;

const mail = (coachId, kind, subject, body) =>
  queueEmail({ toRole: "coach", toId: coachId, kind, subject, body });

export function changePlan(coachId, { tier, interval, simulateFailure = false }) {
  if (!TIERS.includes(tier) || tier === "free") throw fail("Choose a paid plan.");
  if (!INTERVALS.includes(interval)) throw fail("Choose monthly or yearly billing.");

  const key = String(coachId);
  const now = Date.now();
  const current = resolveSub(state.subs[key], now);
  const quote = quoteChange(current, tier, interval, now);
  if (quote.kind === "same") throw fail("You're already on this plan.");

  const stored = settle(state.subs[key], now); // null when on Free
  let next;
  let invoices = state.invoices;

  if (quote.kind === "resume") {
    next = { ...stored, cancelAtPeriodEnd: false, pending: null };
  } else if (quote.kind === "downgrade") {
    next = { ...stored, cancelAtPeriodEnd: false, pending: { tier, interval } };
  } else {
    if (quote.dueToday > 0 && simulateFailure) throw fail("Your card was declined. No changes were made.");
    next = {
      tier,
      interval,
      startedAt: stored?.startedAt ?? now,
      periodStart: now,
      cancelAtPeriodEnd: false,
      pending: null,
    };
    if (quote.dueToday > 0) {
      invoices = [
        {
          id: `inv-${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`,
          coachId,
          at: new Date(now).toISOString(),
          description: `${label(tier, interval)}${quote.kind === "upgrade" ? ", upgrade (prorated)" : ""}`,
          amount: quote.dueToday,
        },
        ...invoices,
      ];
    }
  }

  commit({ subs: { ...state.subs, [key]: next }, invoices });

  if (quote.kind === "downgrade") {
    mail(
      coachId,
      "subscription.scheduled",
      `Plan change scheduled: ${PLANS[tier].name}`,
      `Your plan will switch to ${label(tier, interval)} on ${formatDate(quote.effectiveAt)}. You keep your current features until then.`
    );
  } else if (quote.kind === "resume") {
    mail(coachId, "subscription.resumed", "Your plan will renew", `Your ${label(tier, interval)} plan will renew as usual.`);
  } else {
    mail(
      coachId,
      "subscription.started",
      `You're on ${PLANS[tier].name}`,
      `${label(tier, interval)} is active. ${quote.dueToday > 0 ? `Charged today: ${formatMoney(quote.dueToday)}. ` : ""}Next renewal: ${formatDate(
        renewalDate(now, interval)
      )}.`
    );
  }
  return quote;
}

/** Keeps paid features until the end of the paid period, then moves to Free. */
export function cancelPlan(coachId) {
  const key = String(coachId);
  const stored = settle(state.subs[key], Date.now());
  if (!stored) throw fail("You don't have a paid plan.");
  if (stored.cancelAtPeriodEnd) return;

  commit({ ...state, subs: { ...state.subs, [key]: { ...stored, cancelAtPeriodEnd: true, pending: null } } });
  const view = resolveSub(state.subs[key]);
  mail(
    coachId,
    "subscription.canceled",
    "Your plan has been canceled",
    `You keep ${PLANS[view.tier].name} features until ${formatDate(view.periodEnd)}. After that you'll be on the Free plan.`
  );
}

export function resumePlan(coachId) {
  const key = String(coachId);
  const stored = settle(state.subs[key], Date.now());
  if (!stored || !stored.cancelAtPeriodEnd) return;
  commit({ ...state, subs: { ...state.subs, [key]: { ...stored, cancelAtPeriodEnd: false } } });
}

/** Drops a scheduled downgrade. */
export function clearPending(coachId) {
  const key = String(coachId);
  const stored = settle(state.subs[key], Date.now());
  if (!stored || !stored.pending) return;
  commit({ ...state, subs: { ...state.subs, [key]: { ...stored, pending: null } } });
}