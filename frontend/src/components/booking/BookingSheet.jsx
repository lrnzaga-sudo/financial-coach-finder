import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { X, CalendarPlus, CheckCircle2, Globe } from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { useCoachRules, useSlots } from "../../hooks/useScheduling.js";
import { createBooking } from "../../services/bookingsService.js";
import { loginPath, signupPath } from "../../lib/nav.js";
import { downloadBookingIcs } from "../../lib/ics.js";
import {
  browserTimeZone,
  dateKeyInZone,
  formatTime,
  formatWeekdayShort,
  formatDayNumber,
  formatMonthShort,
  formatLongDate,
  formatDateTimeZoned,
  zoneAbbr,
} from "../../lib/timezone.js";
import TimeZoneSelect from "./TimeZoneSelect.jsx";
import { policySummary, resolvePolicy } from "../../lib/policy.js";

const NOTE_MAX = 300;

function Frame({ titleId, title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-40">
      <div onClick={onClose} aria-hidden="true" className="absolute inset-0 bg-slate-900/40" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="absolute bottom-0 left-1/2 flex max-h-[92dvh] w-full max-w-[430px] -translate-x-1/2 flex-col rounded-t-3xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <h2 id={titleId} className="truncate text-lg font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lavender active:scale-95"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+20px)]">{children}</div>
      </section>
    </div>
  );
}

function SheetBody({ coach, onClose }) {
  const titleId = useId();
  const { isAuthenticated } = useAuth();
  const { rules } = useCoachRules(coach.id);
  const slots = useSlots(coach.id);

  const [tz, setTz] = useState(browserTimeZone);
  const [pickingTz, setPickingTz] = useState(false);
  const [dayKey, setDayKey] = useState(null);
  const [slotMs, setSlotMs] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Group open slots by the day they fall on in the client's zone.
  const days = useMemo(() => {
    const map = new Map();
    slots.forEach((s) => {
      const key = dateKeyInZone(s.startMs, tz);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    });
    return [...map.entries()].map(([key, list]) => ({ key, list }));
  }, [slots, tz]);

  const activeKey = days.some((d) => d.key === dayKey) ? dayKey : days[0]?.key;
  const activeDay = days.find((d) => d.key === activeKey);
  const selected = activeDay?.list.find((s) => s.startMs === slotMs) ?? null;

  const [saving, setSaving] = useState(false);

  const confirm = async () => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      setBooked(await createBooking({ coach, startsAt: selected.startsAt, clientTimezone: tz, note }));
      setError("");
    } catch (err) {
      setError(err.message);
      setSlotMs(null);
    } finally {
      setSaving(false);
    }
  };

  /* ---------- confirmation ---------- */
  if (booked) {
    const start = Date.parse(booked.startsAt);
    return (
      <Frame titleId={titleId} title="Session booked" onClose={onClose}>
        <div role="status" className="flex flex-col items-center rounded-2xl bg-lavender px-6 py-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={28} aria-hidden="true" />
          </span>
          <h3 className="mt-4 font-semibold text-slate-900">You're booked with {coach.name}</h3>
          <p className="mt-2 text-sm font-medium text-slate-900">
            {formatLongDate(start, tz)}, {formatTime(start, tz)} {zoneAbbr(start, tz)}
          </p>
          <p className="text-sm text-slate-500">{booked.durationMin} minutes</p>
          {booked.coachTimezone !== tz && (
            <p className="mt-1 text-xs text-slate-500">
              Coach's time: {formatDateTimeZoned(start, booked.coachTimezone)} {zoneAbbr(start, booked.coachTimezone)}
            </p>
          )}
        </div>
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => downloadBookingIcs(booked)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-brand font-semibold text-brand active:scale-95"
          >
            <CalendarPlus size={18} aria-hidden="true" />
            Add to calendar
          </button>
          <Link
            to="/bookings"
            onClick={onClose}
            className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
          >
            View my bookings
          </Link>
        </div>
      </Frame>
    );
  }

  const title = `Book ${coach.name.split(" ")[0]}`;

  /* ---------- nothing to pick ---------- */
  if (!rules?.enabled || days.length === 0) {
    return (
      <Frame titleId={titleId} title={title} onClose={onClose}>
        <p className="rounded-2xl bg-lavender px-4 py-6 text-center text-sm text-slate-600">
          {rules?.enabled
            ? `No open times in the next ${rules.horizonDays} days. Send ${coach.name.split(" ")[0]} a message to arrange one.`
            : "This coach isn't taking online bookings yet. Send a message to arrange a time."}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-12 w-full rounded-full bg-lavender font-semibold text-slate-900 active:scale-95"
        >
          Close
        </button>
      </Frame>
    );
  }

  const price = Math.round(((coach.hourlyRate * rules.durationMin) / 60) * 100) / 100;

  return (
    <Frame titleId={titleId} title={title} onClose={onClose}>
      <p className="text-sm text-slate-600">
        {rules.durationMin}-minute session · about ${price}. Payment is arranged with your coach.
      </p>

    <p className="mt-2 rounded-2xl bg-lavender px-4 py-3 text-xs text-slate-600">
        <span className="font-semibold text-slate-900">Cancellation policy. </span>
        {policySummary(resolvePolicy(rules))} By booking, you accept this policy.
    </p>

      {/* Time zone */}
      <div className="mt-4 rounded-2xl bg-lavender p-3">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-sm text-slate-700">
            <Globe size={16} aria-hidden="true" className="shrink-0 text-brand" />
            <span className="truncate">Times in {tz.replace(/_/g, " ")}</span>
          </p>
          <button
            type="button"
            onClick={() => setPickingTz((v) => !v)}
            aria-expanded={pickingTz}
            className="min-h-[44px] shrink-0 px-2 text-sm font-semibold text-brand"
          >
            {pickingTz ? "Done" : "Change"}
          </button>
        </div>
        {pickingTz && (
          <div className="pb-1 pt-2">
            <TimeZoneSelect value={tz} onChange={setTz} label="Show times in" />
          </div>
        )}
      </div>

      {/* Day */}
      <h3 className="mt-5 text-sm font-semibold text-slate-900">Choose a day</h3>
      <div role="group" aria-label="Days with open times" className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 py-1">
        {days.map((d) => {
          const first = d.list[0].startMs;
          const active = d.key === activeKey;
          return (
            <button
              key={d.key}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setDayKey(d.key);
                setSlotMs(null);
              }}
              className={`flex h-[72px] w-16 shrink-0 flex-col items-center justify-center rounded-2xl text-sm transition active:scale-95 ${
                active ? "bg-brand text-white" : "bg-lavender text-slate-700"
              }`}
            >
              <span className="text-xs">{formatWeekdayShort(first, tz)}</span>
              <span className="text-lg font-bold leading-tight">{formatDayNumber(first, tz)}</span>
              <span className="text-xs">{formatMonthShort(first, tz)}</span>
            </button>
          );
        })}
      </div>

      {/* Time */}
      <h3 className="mt-5 text-sm font-semibold text-slate-900">Choose a time</h3>
      <div role="group" aria-label="Open times" className="mt-2 grid grid-cols-3 gap-2">
        {activeDay.list.map((s) => (
          <button
            key={s.startMs}
            type="button"
            aria-pressed={selected?.startMs === s.startMs}
            onClick={() => {
              setSlotMs(s.startMs);
              setError("");
            }}
            className={`min-h-[44px] rounded-full text-sm font-medium transition active:scale-95 ${
              selected?.startMs === s.startMs ? "bg-brand text-white" : "bg-lavender text-slate-700"
            }`}
          >
            {formatTime(s.startMs, tz)}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-3 min-h-[20px] text-sm text-slate-600">
        {selected && (
          <>
            <p className="font-medium text-slate-900">
              {formatLongDate(selected.startMs, tz)}, {formatTime(selected.startMs, tz)}–{formatTime(selected.endMs, tz)}{" "}
              {zoneAbbr(selected.startMs, tz)}
            </p>
            {rules.timezone !== tz && (
              <p className="text-xs text-slate-500">
                Coach's time: {formatDateTimeZoned(selected.startMs, rules.timezone)}{" "}
                {zoneAbbr(selected.startMs, rules.timezone)}
              </p>
            )}
          </>
        )}
      </div>

      {/* Note */}
      <label htmlFor="booking-note" className="mt-4 block text-sm font-medium text-slate-900">
        What would you like to cover? <span className="font-normal text-slate-500">(optional)</span>
      </label>
      <textarea
        id="booking-note"
        rows={3}
        maxLength={NOTE_MAX}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="mt-1.5 w-full resize-none rounded-2xl border border-transparent bg-lavender px-4 py-3 text-base text-slate-900 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
      />

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      )}

      {isAuthenticated ? (
        <button
          type="button"
          onClick={confirm}
          disabled={!selected}
          className="mt-4 flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-50"
        >
          Confirm booking
        </button>
      ) : (
        <div className="mt-4 space-y-2">
          <Link
            to={loginPath(`/coaches/${coach.id}`)}
            className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
          >
            Log in to book
          </Link>
          <Link
            to={signupPath(`/coaches/${coach.id}`)}
            className="flex min-h-[44px] w-full items-center justify-center text-sm font-semibold text-brand"
          >
            Create an account
          </Link>
        </div>
      )}
    </Frame>
  );
}

export default function BookingSheet({ open, onClose, coach }) {
  if (!open) return null;
  return <SheetBody coach={coach} onClose={onClose} />;
}