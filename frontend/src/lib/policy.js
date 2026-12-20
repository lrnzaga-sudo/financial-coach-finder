/* Cancellation and refund rules. Payment is arranged between client and coach,
   so a "refund" here is the amount the coach owes the client, tracked per booking. */

export const FREE_CANCEL_OPTIONS = [0, 2, 6, 12, 24, 48, 72]; // hours before start; 0 = until the session starts
export const LATE_REFUND_OPTIONS = [0, 25, 50]; // % refunded after the free window
export const POLICY_DEFAULT = { freeCancelHours: 24, lateRefundPercent: 0 };

const fail = (message, field) => Object.assign(new Error(message), { field });
const round2 = (n) => Math.round(n * 100) / 100;

export const resolvePolicy = (rules) => rules?.policy ?? POLICY_DEFAULT;
export const sessionPrice = (hourlyRate, durationMin) => round2((Number(hourlyRate) * durationMin) / 60);
export const formatMoney = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

export function validatePolicy(input = POLICY_DEFAULT) {
  const freeCancelHours = Number(input.freeCancelHours);
  const lateRefundPercent = Number(input.lateRefundPercent);
  if (!FREE_CANCEL_OPTIONS.includes(freeCancelHours)) throw fail("Choose a free-cancellation window.", "policy");
  if (!LATE_REFUND_OPTIONS.includes(lateRefundPercent)) throw fail("Choose a late-cancellation refund.", "policy");
  return { freeCancelHours, lateRefundPercent };
}

export function policySummary(policy = POLICY_DEFAULT) {
  const { freeCancelHours: h, lateRefundPercent: p } = policy;
  const free =
    h === 0
      ? "Free cancellation until the session starts."
      : `Free cancellation up to ${h} hour${h === 1 ? "" : "s"} before the session.`;
  const late =
    h === 0 ? "" : p === 0 ? " Later cancellations are non-refundable." : ` Later cancellations get a ${p}% refund.`;
  return `${free}${late} If your coach cancels, you get a full refund.`;
}

/** What the client gets back if `by` cancels at `now`. A coach cancellation is always a full refund. */
export function refundOutcome({ startsAt, price, policy }, by, now = Date.now()) {
  if (by === "coach") return { percent: 100, amount: price, free: true };
  const hoursLeft = (Date.parse(startsAt) - now) / 3600000;
  const free = hoursLeft >= policy.freeCancelHours;
  const percent = free ? 100 : policy.lateRefundPercent;
  return { percent, amount: round2((price * percent) / 100), free };
}

export function refundMessage(outcome) {
  if (outcome.percent === 100) return `You'll get a full refund of ${formatMoney(outcome.amount)}.`;
  if (outcome.percent === 0) return "This is after the free-cancellation cutoff, so no refund applies.";
  return `This is after the free-cancellation cutoff, so you'd get a ${outcome.percent}% refund (${formatMoney(outcome.amount)}).`;
}

/** Status line for a cancelled booking. viewer: "client" | "coach". */
export function refundLine(refund, viewer) {
  if (!refund) return "";
  const money = formatMoney(refund.amount);
  const kind = refund.percent === 100 ? "Full refund" : `${refund.percent}% refund`;
  if (viewer === "coach") {
    if (refund.status === "owed") return `Refund owed to the client: ${money} (${refund.percent}%).`;
    if (refund.status === "refunded") return `Refund of ${money} marked as sent.`;
    return "No refund owed.";
  }
  if (refund.status === "owed") return `${kind} of ${money} is due. Your coach arranges refunds directly.`;
  if (refund.status === "refunded") return `Refund of ${money} sent by your coach.`;
  return "No refund applies.";
}