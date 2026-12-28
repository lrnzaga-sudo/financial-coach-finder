import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus } from "lucide-react";
import ConfirmPanel from "../ConfirmPanel.jsx";
import { downloadBookingIcs } from "../../lib/ics.js";
import { browserTimeZone, formatDateTimeZoned, zoneAbbr } from "../../lib/timezone.js";
import { POLICY_DEFAULT, formatMoney, policySummary, refundLine, refundMessage, refundOutcome } from "../../lib/policy.js";
import ChatButton from "../messaging/ChatButton.jsx";

export default function BookingCard({ booking, onCancel }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const tz = browserTimeZone();
  const start = Date.parse(booking.startsAt);
  const cancelled = booking.status === "cancelled";
  const ended = !cancelled && Date.parse(booking.endsAt) <= Date.now();
  const upcoming = !cancelled && !ended;
  const started = start <= Date.now();

  const policy = booking.policy ?? POLICY_DEFAULT;
  const price = booking.price ?? 0;

  const badge = cancelled
    ? { label: "Cancelled", cls: "bg-rose-50 text-rose-600" }
    : ended
    ? { label: "Completed", cls: "bg-slate-100 text-slate-500" }
    : started
    ? { label: "In progress", cls: "bg-amber-50 text-amber-700" }
    : { label: "Upcoming", cls: "bg-emerald-50 text-emerald-600" };

  const outcome = refundOutcome({ startsAt: booking.startsAt, price, policy }, "client");
  const cancelMessage =
    price > 0
      ? `${refundMessage(outcome)} The time will open up for other clients.`
      : "The time will open up for other clients.";

  const cancel = () => {
    try {
      onCancel(booking.id);
      setConfirming(false);
    } catch (err) {
      setError(err.message);
      setConfirming(false);
    }
  };

  return (
    <li className="rounded-3xl bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <img src={booking.coachPhoto} alt="" className="h-12 w-12 shrink-0 rounded-2xl bg-slate-200 object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Link to={`/coaches/${booking.coachId}`} className="truncate font-semibold text-slate-900">
              {booking.coachName}
            </Link>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          </div>
          <p className="mt-0.5 text-sm text-slate-700">
            {formatDateTimeZoned(start, tz)} {zoneAbbr(start, tz)} · {booking.durationMin} min
            {price > 0 && ` · ${formatMoney(price)}`}
          </p>
          {booking.coachTimezone !== tz && (
            <p className="text-xs text-slate-500">
              Coach's time: {formatDateTimeZoned(start, booking.coachTimezone)} {zoneAbbr(start, booking.coachTimezone)}
            </p>
          )}
        </div>
      </div>

      {booking.note && <p className="mt-3 rounded-2xl bg-lavender px-4 py-3 text-sm text-slate-700">{booking.note}</p>}

      {cancelled && booking.cancelledBy === "coach" && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          Cancelled by your coach{booking.cancelReason ? `: ${booking.cancelReason}` : "."}
        </p>
      )}
      {cancelled && booking.refund && (
        <p className="mt-3 rounded-xl bg-lavender px-3 py-2 text-sm text-slate-700">{refundLine(booking.refund, "client")}</p>
      )}

      {!cancelled && (
        <ChatButton
          coach={{ id: booking.coachId, name: booking.coachName, photo: booking.coachPhoto }}
          className="mt-3"
        />
      )}

      {upcoming && <p className="mt-3 text-xs text-slate-500">{policySummary(policy)}</p>}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {upcoming &&
        (confirming ? (
          <div className="mt-3">
            <ConfirmPanel
              title="Cancel this session?"
              message={cancelMessage}
              confirmLabel="Cancel session"
              onConfirm={cancel}
              onCancel={() => setConfirming(false)}
            />
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => downloadBookingIcs(booking)}
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-brand text-sm font-semibold text-brand active:scale-95"
            >
              <CalendarPlus size={16} aria-hidden="true" />
              Add to calendar
            </button>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={started}
              className="h-11 rounded-full border border-rose-300 text-sm font-semibold text-rose-600 active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        ))}
    </li>
  );
}