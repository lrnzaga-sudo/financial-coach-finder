import { useState } from "react";
import { Lock, Minus, TrendingDown, TrendingUp } from "lucide-react";
import { useAnalytics } from "../../hooks/useAnalytics.js";
import { useSubscription } from "../../hooks/useSubscription.js";
import { RANGES } from "../../lib/analytics.js";
import { PLANS } from "../../lib/plans.js";
import { formatMoney } from "../../lib/policy.js";
import { seedDemoAnalytics, clearAnalytics } from "../../services/analyticsService.js";
import BarChart from "./BarChart.jsx";

const METRICS = [
  { key: "views", label: "Views", pro: false },
  { key: "contacts", label: "Contacts", pro: false },
  { key: "impressions", label: "Impressions", pro: true },
  { key: "saves", label: "Saves", pro: true },
  { key: "bookings", label: "Bookings", pro: true },
];

const pct = (a, b) => (b > 0 ? `${Math.round((a / b) * 1000) / 10}%` : "—");

function Delta({ value }) {
  if (value === null) return <span className="text-xs font-medium text-slate-500">New</span>;
  if (value === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs font-medium text-slate-500">
        <Minus size={12} aria-hidden="true" />0%
      </span>
    );
  }
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? "text-emerald-600" : "text-rose-500"}`}>
      <Icon size={12} aria-hidden="true" />
      {up ? "+" : ""}
      {value}%
    </span>
  );
}

function Kpi({ label, value, delta, locked, onUpgrade }) {
  if (locked) {
    return (
      <button
        type="button"
        onClick={onUpgrade}
        className="flex min-h-[88px] flex-col items-start justify-between rounded-2xl bg-white p-4 text-left shadow-sm active:scale-95"
      >
        <span className="text-xs text-slate-500">{label}</span>
        <span className="flex items-center gap-1 text-sm font-semibold text-brand">
          <Lock size={14} aria-hidden="true" />
          Pro
        </span>
      </button>
    );
  }
  return (
    <div className="flex min-h-[88px] flex-col justify-between rounded-2xl bg-white p-4 shadow-sm">
      <span className="text-xs text-slate-500">{label}</span>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        {delta !== undefined && <Delta value={delta} />}
      </div>
    </div>
  );
}

export default function AnalyticsPanel({ coachId, onUpgrade }) {
  const { sub, entitlements: ent, remote } = useSubscription(coachId);
  const [range, setRange] = useState(7);
  const [metric, setMetric] = useState("views");

  const days = Math.min(range, ent.analyticsDays);
  const { series, totals, deltas } = useAnalytics(coachId, days);

  const locked = (m) => m.pro && !ent.fullAnalytics;
  const shown = METRICS.find((m) => m.key === metric && !locked(m)) ?? METRICS[0];

  const funnel = [
    { label: "Impressions", value: totals.impressions },
    { label: "Profile views", value: totals.views, rate: pct(totals.views, totals.impressions), of: "of impressions" },
    { label: "Messages & inquiries", value: totals.contacts, rate: pct(totals.contacts, totals.views), of: "of views" },
    { label: "Bookings", value: totals.bookings, rate: pct(totals.bookings, totals.views), of: "of views" },
  ];
  const funnelMax = Math.max(1, funnel[0].value, funnel[1].value);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        {PLANS[sub.tier].name} plan.{" "}
        {ent.fullAnalytics ? "Full analytics are on." : "Showing the last 7 days. Upgrade for 30 and 90 days and more detail."}
      </p>

      <div role="group" aria-label="Date range" className="flex gap-2">
        {RANGES.map((r) => {
          const isLocked = r > ent.analyticsDays;
          return (
            <button
              key={r}
              type="button"
              aria-pressed={r === days}
              onClick={() => (isLocked ? onUpgrade() : setRange(r))}
              className={`flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-full text-sm font-medium transition active:scale-95 ${
                r === days ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
              }`}
            >
              {isLocked && <Lock size={14} aria-hidden="true" />}
              {r} days
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Kpi label="Profile views" value={totals.views} delta={deltas.views} />
        <Kpi label="Messages & inquiries" value={totals.contacts} delta={deltas.contacts} />
        <Kpi label="Impressions" value={totals.impressions} delta={deltas.impressions} locked={!ent.fullAnalytics} onUpgrade={onUpgrade} />
        <Kpi label="Saves" value={totals.saves} delta={deltas.saves} locked={!ent.fullAnalytics} onUpgrade={onUpgrade} />
        <Kpi label="Bookings" value={totals.bookings} delta={deltas.bookings} locked={!ent.fullAnalytics} onUpgrade={onUpgrade} />
        <Kpi label="Booked value" value={formatMoney(totals.value)} delta={deltas.value} locked={!ent.fullAnalytics} onUpgrade={onUpgrade} />
        <Kpi label="Booking rate" value={pct(totals.bookings, totals.views)} locked={!ent.fullAnalytics} onUpgrade={onUpgrade} />
      </div>

      <section aria-labelledby="an-chart" className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="an-chart" className="font-semibold text-slate-900">
          Daily trend
        </h2>
        <div role="group" aria-label="Metric" className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
          {METRICS.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={shown.key === m.key}
              onClick={() => (locked(m) ? onUpgrade() : setMetric(m.key))}
              className={`flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
                shown.key === m.key ? "bg-brand text-white" : "bg-lavender text-slate-700"
              }`}
            >
              {locked(m) && <Lock size={14} aria-hidden="true" />}
              {m.label}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <BarChart data={series.map((d) => ({ key: d.key, value: d[shown.key] }))} label={shown.label} />
        </div>
      </section>

      <section aria-labelledby="an-funnel" className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="an-funnel" className="font-semibold text-slate-900">
          Conversion funnel
        </h2>
        {ent.fullAnalytics ? (
          <ul className="mt-3 space-y-3">
            {funnel.map((s) => (
              <li key={s.label}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-slate-700">{s.label}</span>
                  <span className="font-semibold text-slate-900">
                    {s.value}
                    {s.rate && <span className="ml-2 font-normal text-slate-500">{s.rate} {s.of}</span>}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-lavender">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(s.value / funnelMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={onUpgrade}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-lavender px-4 py-4 text-sm font-semibold text-brand active:scale-95"
          >
            <Lock size={16} aria-hidden="true" />
            See how visitors become clients with Pro
          </button>
        )}
      </section>

      {import.meta.env.DEV && !remote && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => seedDemoAnalytics(coachId)}
            className="h-11 flex-1 rounded-full border border-slate-300 text-sm font-semibold text-slate-700 active:scale-95"
          >
            Load sample data
          </button>
          <button
            type="button"
            onClick={() => clearAnalytics(coachId)}
            className="h-11 flex-1 rounded-full border border-slate-300 text-sm font-semibold text-slate-700 active:scale-95"
          >
            Clear data
          </button>
        </div>
      )}
    </div>
  );
}