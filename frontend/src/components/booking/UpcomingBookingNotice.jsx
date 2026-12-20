import { Link } from "react-router-dom";
import { useMyBookings } from "../../hooks/useScheduling.js";
import { browserTimeZone, formatDateTimeZoned, zoneAbbr } from "../../lib/timezone.js";

export default function UpcomingBookingNotice({ coachId }) {
  const { upcoming } = useMyBookings();
  const next = upcoming.find((b) => String(b.coachId) === String(coachId));
  if (!next) return null;

  const tz = browserTimeZone();
  const start = Date.parse(next.startsAt);

  return (
    <Link
      to="/bookings"
      className="mt-4 flex min-h-[44px] items-center justify-between gap-3 rounded-2xl bg-lavender px-4 py-3 text-sm text-slate-700"
    >
      <span>
        Session booked: {formatDateTimeZoned(start, tz)} {zoneAbbr(start, tz)}
      </span>
      <span className="shrink-0 font-semibold text-brand">View</span>
    </Link>
  );
}