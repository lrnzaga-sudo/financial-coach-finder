import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { useCoachRules } from "../../hooks/useScheduling.js";
import { DURATIONS, WEEKDAYS, MAX_WINDOWS_PER_DAY, defaultWeekly } from "../../lib/availability.js";
import { browserTimeZone, dateKeyInZone, formatDateKey } from "../../lib/timezone.js";
import TextField from "../TextField.jsx";
import TimeZoneSelect from "./TimeZoneSelect.jsx";
import {
  FREE_CANCEL_OPTIONS,
  LATE_REFUND_OPTIONS,
  POLICY_DEFAULT,
  policySummary,
} from "../../lib/policy.js";

const blank = () => ({
  enabled: true,
  timezone: browserTimeZone(),
  durationMin: 60,
  noticeHours: 12,
  horizonDays: 21,
  weekly: defaultWeekly(),
  blockedDates: [],
policy: { ...POLICY_DEFAULT },
});

const clone = (r) => ({
    ...r,
    weekly: Object.fromEntries(Object.entries(r.weekly).map(([d, list]) => [d, list.map((w) => ({ ...w }))])),
    blockedDates: [...r.blockedDates],
    policy: { ...(r.policy ?? POLICY_DEFAULT) },
});

const timeInput =
  "h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-lavender px-3 text-base text-slate-900 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30";

function AvailabilityEditorForm({ coachId }) {
  const { rules, save } = useCoachRules(coachId);
  const [draft, setDraft] = useState(() => clone(rules ?? blank()));
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);
  const [dayOff, setDayOff] = useState("");

  const patch = (change) => {
    setDraft((d) => ({ ...d, ...change }));
    setSaved(false);
    setErrors({});
  };

  const setWindows = (day, windows) => patch({ weekly: { ...draft.weekly, [day]: windows } });
  const updateWindow = (day, i, field, value) =>
    setWindows(
      day,
      draft.weekly[day].map((w, idx) => (idx === i ? { ...w, [field]: value } : w))
    );
  const addWindow = (day) => {
    const list = draft.weekly[day] ?? [];
    setWindows(day, [...list, list.length ? { start: "13:00", end: "17:00" } : { start: "09:00", end: "12:00" }]);
  };
  const removeWindow = (day, i) =>
    setWindows(
      day,
      draft.weekly[day].filter((_, idx) => idx !== i)
    );

  const addDayOff = () => {
    if (dayOff && !draft.blockedDates.includes(dayOff)) {
      patch({ blockedDates: [...draft.blockedDates, dayOff].sort() });
    }
    setDayOff("");
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await save(draft);
      setErrors({});
      setSaved(true);
    } catch (err) {
      setSaved(false);
      setErrors({ [err.field || "form"]: err.message });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-sm">
        <div>
          <p className="font-semibold text-slate-900">Accept online bookings</p>
          <p className="text-sm text-slate-500">
            {draft.enabled ? "Clients can book your open times." : "Booking is switched off."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={draft.enabled}
          aria-label="Accept online bookings"
          onClick={() => patch({ enabled: !draft.enabled })}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${draft.enabled ? "bg-brand" : "bg-slate-300"}`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
              draft.enabled ? "left-7" : "left-1"
            }`}
          />
        </button>
      </div>

      <div className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <TimeZoneSelect
          label="Your time zone"
          value={draft.timezone}
          onChange={(timezone) => patch({ timezone })}
          help="Your hours below are in this zone. Clients see them converted to their own."
        />
        {errors.timezone && <p className="px-2 text-xs text-rose-500">{errors.timezone}</p>}

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-900">Session length</p>
          <div role="group" aria-label="Session length" className="grid grid-cols-4 gap-2">
            {DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={Number(draft.durationMin) === m}
                onClick={() => patch({ durationMin: m })}
                className={`min-h-[44px] rounded-full text-sm font-medium transition active:scale-95 ${
                  Number(draft.durationMin) === m ? "bg-brand text-white" : "bg-lavender text-slate-700"
                }`}
              >
                {m} min
              </button>
            ))}
          </div>
          {errors.durationMin && <p className="mt-1 px-2 text-xs text-rose-500">{errors.durationMin}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextField
            variant="filled"
            id="av-notice"
            label="Minimum notice (hours)"
            type="number"
            inputMode="numeric"
            value={draft.noticeHours}
            onChange={(e) => patch({ noticeHours: e.target.value })}
            error={errors.noticeHours}
          />
          <TextField
            variant="filled"
            id="av-horizon"
            label="Bookable ahead (days)"
            type="number"
            inputMode="numeric"
            value={draft.horizonDays}
            onChange={(e) => patch({ horizonDays: e.target.value })}
            error={errors.horizonDays}
          />
        </div>
      </div>

      <section aria-labelledby="av-weekly" className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="av-weekly" className="font-semibold text-slate-900">
          Weekly hours
        </h2>
        {errors.weekly && <p className="text-xs text-rose-500">{errors.weekly}</p>}

        {WEEKDAYS.map(({ day, label }) => {
          const windows = draft.weekly[day] ?? [];
          return (
            <div key={day} className="border-t border-slate-100 pt-3 first:border-0 first:pt-0">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-slate-900">{label}</p>
                {windows.length < MAX_WINDOWS_PER_DAY && (
                  <button
                    type="button"
                    onClick={() => addWindow(day)}
                    className="flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-brand"
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add hours
                  </button>
                )}
              </div>
              {windows.length === 0 && <p className="text-sm text-slate-400">Unavailable</p>}
              {windows.map((w, i) => (
                <div key={i} className="mt-2 flex items-center gap-2">
                  <input
                    type="time"
                    aria-label={`${label} start ${i + 1}`}
                    value={w.start}
                    onChange={(e) => updateWindow(day, i, "start", e.target.value)}
                    className={timeInput}
                  />
                  <span aria-hidden="true" className="text-slate-400">
                    to
                  </span>
                  <input
                    type="time"
                    aria-label={`${label} end ${i + 1}`}
                    value={w.end}
                    onChange={(e) => updateWindow(day, i, "end", e.target.value)}
                    className={timeInput}
                  />
                  <button
                    type="button"
                    onClick={() => removeWindow(day, i)}
                    aria-label={`Remove ${label} hours ${i + 1}`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 active:scale-95"
                  >
                    <Trash2 size={18} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {errors[`day-${day}`] && (
                <p role="alert" className="mt-1 px-1 text-xs text-rose-500">
                  {errors[`day-${day}`]}
                </p>
              )}
            </div>
          );
        })}
      </section>

      <section aria-labelledby="av-off" className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="av-off" className="font-semibold text-slate-900">
          Days off
        </h2>
        <div className="mt-3 flex items-center gap-2">
          <input
            type="date"
            aria-label="Add a day off"
            min={dateKeyInZone(Date.now(), draft.timezone)}
            value={dayOff}
            onChange={(e) => setDayOff(e.target.value)}
            className={timeInput}
          />
          <button
            type="button"
            onClick={addDayOff}
            className="h-11 shrink-0 rounded-full bg-lavender px-5 text-sm font-semibold text-brand active:scale-95"
          >
            Add
          </button>
        </div>
        {draft.blockedDates.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {draft.blockedDates.map((d) => (
              <li key={d} className="flex items-center gap-1 rounded-full bg-lavender py-1 pl-4 pr-1 text-sm text-slate-700">
                {formatDateKey(d)}
                <button
                  type="button"
                  onClick={() => patch({ blockedDates: draft.blockedDates.filter((x) => x !== d) })}
                  aria-label={`Remove ${formatDateKey(d)}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 active:scale-95"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

        <section aria-labelledby="av-policy" className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="av-policy" className="font-semibold text-slate-900">
          Cancellation policy
        </h2>

        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-900">Free cancellation</p>
          <div role="group" aria-label="Free cancellation window" className="flex flex-wrap gap-2">
            {FREE_CANCEL_OPTIONS.map((h) => (
              <button
                key={h}
                type="button"
                aria-pressed={draft.policy.freeCancelHours === h}
                onClick={() => patch({ policy: { ...draft.policy, freeCancelHours: h } })}
                className={`min-h-[44px] rounded-full px-4 text-sm font-medium transition active:scale-95 ${
                  draft.policy.freeCancelHours === h ? "bg-brand text-white" : "bg-lavender text-slate-700"
                }`}
              >
                {h === 0 ? "Until start" : `${h}h before`}
              </button>
            ))}
          </div>
        </div>

        {draft.policy.freeCancelHours > 0 && (
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-900">Refund for later cancellations</p>
            <div role="group" aria-label="Late cancellation refund" className="flex gap-2">
              {LATE_REFUND_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={draft.policy.lateRefundPercent === p}
                  onClick={() => patch({ policy: { ...draft.policy, lateRefundPercent: p } })}
                  className={`min-h-[44px] rounded-full px-4 text-sm font-medium transition active:scale-95 ${
                    draft.policy.lateRefundPercent === p ? "bg-brand text-white" : "bg-lavender text-slate-700"
                  }`}
                >
                  {p === 0 ? "None" : `${p}%`}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="rounded-2xl bg-lavender px-4 py-3 text-sm text-slate-600">{policySummary(draft.policy)}</p>
        {errors.policy && (
          <p role="alert" className="text-xs text-rose-500">
            {errors.policy}
          </p>
        )}
      </section>

      {errors.form && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {errors.form}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
          Availability saved.
        </p>
      )}

      <button
        type="submit"
        className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
      >
        Save availability
      </button>
    </form>
  );
}

/** Waits for the coach's saved hours (from the backend) before showing the form. */
export default function AvailabilityEditor(props) {
  const { loaded } = useCoachRules(props.coachId);
  if (!loaded) return <p role="status" className="p-6 text-center text-sm text-slate-500">Loading your hours...</p>;
  return <AvailabilityEditorForm {...props} />;
}