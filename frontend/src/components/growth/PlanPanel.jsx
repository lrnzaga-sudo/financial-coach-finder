import { useState } from "react";
import { Check } from "lucide-react";
import { useSubscription } from "../../hooks/useSubscription.js";
import { PLANS, TIERS, priceLabel } from "../../lib/plans.js";
import { quoteChange, renewalDate } from "../../lib/billing.js";
import { formatMoney } from "../../lib/policy.js";
import { formatDate } from "../../lib/format.js";
import ConfirmPanel from "../ConfirmPanel.jsx";

const CTA = { same: "Current plan", resume: "Keep this plan", upgrade: "Upgrade", downgrade: "Switch at renewal" };

export default function PlanPanel({ coachId }) {
  const { sub, invoices, changePlan, cancel, resume, clearPending, remote, loaded, loadError } = useSubscription(coachId);
  const [billing, setBilling] = useState(sub.interval ?? "month");
  const [selected, setSelected] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [decline, setDecline] = useState(false);

  const quote = selected ? quoteChange(sub, selected, billing) : null;

  const choose = (tier) => {
    setError("");
    setNotice("");
    if (tier === "free") {
      setSelected(null);
      setConfirmCancel(true);
    } else {
      setConfirmCancel(false);
      setSelected(tier);
    }
  };

  const confirm = async () => {
    try {
      const q = await changePlan({ tier: selected, interval: billing, simulateFailure: decline });
      setNotice(
        q.kind === "downgrade"
          ? `Your plan will switch to ${PLANS[selected].name} on ${formatDate(q.effectiveAt)}.`
          : q.kind === "resume"
          ? "Your plan will renew as usual."
          : `You're now on ${PLANS[selected].name}.`
      );
      setError("");
      setSelected(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const run = async (action, message = "") => {
    try {
      setError("");
      await action();
      setNotice(message);
    } catch (err) {
      setNotice(err.message);
    }
  };

  if (remote && !loaded) {
    return <p role="status" className="text-sm text-slate-500">{loadError || "Loading your plan..."}</p>;
  }

  const status =
    sub.status === "canceling"
      ? { text: `Ends ${formatDate(sub.periodEnd)}`, cls: "bg-amber-100 text-amber-800" }
      : sub.status === "active"
      ? { text: "Active", cls: "bg-emerald-50 text-emerald-600" }
      : { text: "Free", cls: "bg-slate-100 text-slate-500" };

  return (
    <div className="space-y-4">
      {/* Current plan */}
      <section aria-labelledby="pl-current" className="rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">Your plan</p>
            <h2 id="pl-current" className="text-xl font-bold text-slate-900">
              {PLANS[sub.tier].name}
            </h2>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${status.cls}`}>{status.text}</span>
        </div>

        {sub.status === "active" && (
          <p className="mt-2 text-sm text-slate-600">
            {sub.interval === "year" ? "Billed yearly" : "Billed monthly"} · renews on {formatDate(sub.renewsAt)}
          </p>
        )}
        {sub.status === "canceling" && (
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-sm text-slate-600">You keep {PLANS[sub.tier].name} features until then.</p>
            <button
              type="button"
              onClick={() => run(resume)}
              className="min-h-[44px] shrink-0 px-2 text-sm font-semibold text-brand"
            >
              Resume plan
            </button>
          </div>
        )}
        {sub.pending && (
          <div className="mt-2 rounded-2xl bg-lavender px-4 py-3">
            <p className="text-sm text-slate-700">
              Switching to {PLANS[sub.pending.tier].name} ({sub.pending.interval === "year" ? "yearly" : "monthly"}) on{" "}
              {formatDate(sub.periodEnd)}.
            </p>
            <button type="button" onClick={() => run(clearPending)} className="mt-1 min-h-[44px] text-sm font-semibold text-brand">
              Keep current plan
            </button>
          </div>
        )}
        {sub.tier !== "free" && !sub.cancelAtPeriodEnd && (
          <button
            type="button"
            onClick={() => choose("free")}
            className="mt-3 min-h-[44px] text-sm font-semibold text-rose-600"
          >
            Cancel plan
          </button>
        )}
      </section>

      {confirmCancel && (
        <ConfirmPanel
          title="Cancel your plan?"
          message={`You'll keep ${PLANS[sub.tier].name} features until ${formatDate(sub.periodEnd)}. After that you'll be on Free${
            sub.tier === "featured" ? " and your Featured placement will end" : ""
          }.`}
          confirmLabel="Cancel plan"
          onConfirm={() => {
            setConfirmCancel(false);
            run(cancel, `Your plan ends on ${formatDate(sub.periodEnd)}.`);
          }}
          onCancel={() => setConfirmCancel(false)}
        />
      )}

      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
          {notice}
        </p>
      )}

      {/* Billing interval */}
      <div role="group" aria-label="Billing period" className="grid grid-cols-2 gap-2">
        {[
          ["month", "Monthly"],
          ["year", "Yearly · 2 months free"],
        ].map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={billing === key}
            onClick={() => {
              setBilling(key);
              setSelected(null);
            }}
            className={`min-h-[44px] rounded-full px-3 text-sm font-medium transition active:scale-95 ${
              billing === key ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      {/* Plans */}
      <ul className="space-y-3">
        {TIERS.map((tier) => {
          const plan = PLANS[tier];
          const current = sub.tier === tier;
          const kind = tier === "free" ? null : quoteChange(sub, tier, billing).kind;
          const disabled = tier === "free" ? sub.tier === "free" : kind === "same";
          const text =
            tier === "free"
              ? sub.tier === "free"
                ? "Current plan"
                : "Downgrade to Free"
              : kind === "new"
              ? `Choose ${plan.name}`
              : CTA[kind];

          return (
            <li
              key={tier}
              className={`rounded-3xl bg-white p-5 shadow-sm ${current ? "ring-2 ring-brand" : ""}`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="font-semibold text-slate-900">{priceLabel(tier, billing)}</p>
              </div>
              <p className="text-sm text-slate-500">{plan.blurb}</p>
              <ul className="mt-3 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => choose(tier)}
                disabled={disabled}
                className={`mt-4 flex h-12 w-full items-center justify-center rounded-full font-semibold transition active:scale-95 disabled:opacity-50 ${
                  tier === "free" ? "border border-slate-300 text-slate-700" : "bg-brand text-white shadow-lg shadow-brand/30"
                }`}
              >
                {text}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Checkout */}
      {selected && quote && (
        <section aria-labelledby="pl-checkout" className="space-y-3 rounded-3xl border border-brand bg-white p-5 shadow-sm">
          <h3 id="pl-checkout" className="font-semibold text-slate-900">
            Confirm {PLANS[selected].name} ({billing === "year" ? "yearly" : "monthly"})
          </h3>

          {quote.kind === "downgrade" ? (
            <p className="text-sm text-slate-600">
              This takes effect on {formatDate(quote.effectiveAt)}. You keep {PLANS[sub.tier].name} features until then.
              Nothing is charged today.
            </p>
          ) : quote.kind === "resume" ? (
            <p className="text-sm text-slate-600">Your plan will keep renewing. Nothing is charged today.</p>
          ) : (
            <dl className="space-y-1 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">{PLANS[selected].name}</dt>
                <dd className="text-slate-900">{formatMoney(quote.price)}</dd>
              </div>
              {quote.credit > 0 && (
                <div className="flex justify-between">
                  <dt className="text-slate-600">Credit for unused time</dt>
                  <dd className="text-emerald-600">−{formatMoney(quote.credit)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-100 pt-2 font-semibold">
                <dt className="text-slate-900">Due today</dt>
                <dd className="text-slate-900">{formatMoney(quote.dueToday)}</dd>
              </div>
              <p className="pt-1 text-xs text-slate-500">
                Renews on {formatDate(renewalDate(Date.now(), billing))}. Cancel any time.
              </p>
            </dl>
          )}

          <p className="rounded-2xl bg-lavender px-4 py-3 text-xs text-slate-600">
            Payments are simulated in this preview. No card details are collected.
          </p>

          {import.meta.env.DEV && quote.dueToday > 0 && (
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-slate-700">
              <input type="checkbox" checked={decline} onChange={(e) => setDecline(e.target.checked)} className="h-5 w-5" />
              Simulate a declined payment (dev only)
            </label>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="h-12 flex-1 rounded-full border border-slate-300 font-semibold text-slate-700 active:scale-95"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              className="h-12 flex-1 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
            >
              {quote.kind === "downgrade"
                ? "Schedule change"
                : quote.kind === "resume"
                ? "Keep plan"
                : quote.dueToday > 0
                ? `Pay ${formatMoney(quote.dueToday)}`
                : "Confirm"}
            </button>
          </div>
        </section>
      )}

      {/* Invoices */}
      <section aria-labelledby="pl-invoices" className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="pl-invoices" className="font-semibold text-slate-900">
          Billing history
        </h2>
        {invoices.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No payments yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {invoices.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block text-slate-900">{i.description}</span>
                  <span className="text-xs text-slate-500">{formatDate(i.at)}</span>
                </span>
                <span className="shrink-0 font-semibold text-slate-900">{formatMoney(i.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}