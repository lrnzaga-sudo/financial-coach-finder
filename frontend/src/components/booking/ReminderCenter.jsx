import { useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { BellRing, X } from "lucide-react";
import { useReminders } from "../../hooks/useReminders.js";
import { getBookings, subscribe } from "../../services/bookingsService.js";
import { processReminders } from "../../services/remindersService.js";
import { timeUntil } from "../../lib/bookingMessages.js";
import { browserTimeZone, formatDateTimeZoned, zoneAbbr } from "../../lib/timezone.js";

const TICK_MS = 30000;

/** Mount once in App. Runs the reminder check and shows upcoming-session banners. */
export default function ReminderCenter() {
  const [now, setNow] = useState(() => Date.now());
  const bookings = useSyncExternalStore(subscribe, getBookings, getBookings);
  const { entries, dismiss } = useReminders(now);

  useEffect(() => {
    const run = () => {
      processReminders();
      setNow(Date.now());
    };
    run();
    const timer = setInterval(run, TICK_MS);
    const onVisible = () => document.visibilityState === "visible" && run();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [bookings]);

  if (entries.length === 0) return null;

  const tz = browserTimeZone();

  return (
    <div className="pointer-events-none fixed left-1/2 top-0 z-50 w-full max-w-[430px] -translate-x-1/2 space-y-2 px-3 pt-[calc(env(safe-area-inset-top)+8px)]">
      {entries.slice(0, 2).map(({ entry, booking }) => {
        const start = Date.parse(booking.startsAt);
        return (
          <div
            key={entry.id}
            role="status"
            className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-slate-900 py-1 pl-4 pr-1 text-sm text-white shadow-lg"
          >
            <BellRing size={18} aria-hidden="true" className="shrink-0 text-amber-300" />
            <Link to="/bookings" className="min-h-[44px] min-w-0 flex-1 py-2">
              <span className="block font-semibold">Session in {timeUntil(start - now)}</span>
              <span className="block truncate text-white/80">
                {booking.coachName} · {formatDateTimeZoned(start, tz)} {zoneAbbr(start, tz)}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => dismiss(entry.id)}
              aria-label="Dismiss reminder"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}