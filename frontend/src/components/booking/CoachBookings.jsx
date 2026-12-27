import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useCoachRules, useCoachBookings } from "../../hooks/useScheduling.js";
import { openConversationAsCoach } from "../../services/messagesService.js";
import { browserTimeZone, formatDateTimeZoned, zoneAbbr } from "../../lib/timezone.js";
import { formatMoney, refundLine } from "../../lib/policy.js";
import ReasonForm from "../admin/ReasonForm.jsx";

function BookingRow({ booking, tz, onCancel, onRefund, onMessage }) {
  const [cancelling, setCancelling] = useState(false);
  const start = Date.parse(booking.startsAt);
  const cancelled = booking.status === "cancelled";
  const ended = !cancelled && Date.parse(booking.endsAt) <= Date.now();
  const canCancel = !cancelled && start > Date.now();

  const badge = cancelled
    ? { label: "Cancelled", cls: "bg-rose-50 text-rose-600" }
    : ended
    ? { label: "Completed", cls: "bg-slate-100 text-slate-500" }
    : { label: "Confirmed", cls: "bg-emerald-50 text-emerald-600" };

  return (
    <li className="rounded-3xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{booking.clientName}</p>
          <p className="text-sm text-slate-700">
            {formatDateTimeZoned(start, tz)} {zoneAbbr(start, tz)} · {booking.durationMin} min
            {booking.price > 0 && ` · ${formatMoney(booking.price)}`}
          </p>
          <p className="text-xs text-slate-500">Client's time zone: {booking.clientTimezone.replace(/_/g, " ")}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
      </div>

      {booking.note && <p className="mt-3 rounded-2xl bg-lavender px-4 py-3 text-sm text-slate-700">{booking.note}</p>}
      {cancelled && booking.cancelledBy === "coach" && booking.cancelReason && (
        <p className="mt-3 text-sm text-slate-500">Reason: {booking.cancelReason}</p>
      )}
      {cancelled && booking.cancelledBy === "client" && <p className="mt-3 text-sm text-slate-500">Cancelled by the client.</p>}

      {cancelled && booking.refund && (
        <div className="mt-3 rounded-2xl bg-lavender px-4 py-3">
          <p className="text-sm text-slate-700">{refundLine(booking.refund, "coach")}</p>
          {booking.refund.status === "owed" && (
            <button
              type="button"
              onClick={() => onRefund(booking.id)}
              className="mt-2 h-11 w-full rounded-full bg-brand text-sm font-semibold text-white active:scale-95"
            >
              Mark refund as sent
            </button>
          )}
        </div>
      )}

      {onMessage && !cancelled && (
        <button
          type="button"
          onClick={() => onMessage(booking)}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border border-brand text-sm font-semibold text-brand active:scale-95"
        >
          <MessageCircle size={16} aria-hidden="true" />
          Message client
        </button>
      )}

      {canCancel &&
        (cancelling ? (
          <div className="mt-3">
            <ReasonForm
              label="Reason (shown to the client)"
              submitLabel="Cancel session"
              onSubmit={(reason) => {
                onCancel(booking.id, reason);
                setCancelling(false);
              }}
              onCancel={() => setCancelling(false)}
            />
            <p className="mt-2 text-xs text-slate-500">The client will be owed a full refund.</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCancelling(true)}
            className="mt-3 h-11 w-full rounded-full border border-rose-300 text-sm font-semibold text-rose-600 active:scale-95"
          >
            Cancel session
          </button>
        ))}
    </li>
  );
}

export default function CoachBookings({ coachId, onMessage }) {
  const { rules } = useCoachRules(coachId);
  const { upcoming, past, cancel, markRefunded } = useCoachBookings(coachId);
  const [chatError, setChatError] = useState("");
  const tz = rules?.timezone ?? browserTimeZone();

  const openChat = async (booking) => {
    try {
      setChatError("");
      const conversation = await openConversationAsCoach({
        coachId: booking.coachId,
        coachName: booking.coachName,
        coachPhoto: booking.coachPhoto,
        clientId: booking.clientId,
        clientName: booking.clientName,
      });
      onMessage?.(conversation.id);
    } catch (err) {
      setChatError(err.message);
    }
  };

  const rowProps = { tz, onCancel: cancel, onRefund: markRefunded, onMessage: onMessage ? openChat : undefined };

  return (
    <div className="space-y-5">
      <p className="text-xs text-slate-500">Times shown in your time zone ({tz.replace(/_/g, " ")}).</p>

      {chatError && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {chatError}
        </p>
      )}

      <section aria-labelledby="bk-up">
        <h2 id="bk-up" className="mb-2 font-semibold text-slate-900">
          Upcoming ({upcoming.length})
        </h2>
        {upcoming.length === 0 ? (
          <p className="rounded-3xl bg-white p-5 text-center text-sm text-slate-500 shadow-sm">No sessions booked yet.</p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((b) => (
              <BookingRow key={b.id} booking={b} {...rowProps} />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="bk-past">
          <h2 id="bk-past" className="mb-2 font-semibold text-slate-900">
            Past and cancelled
          </h2>
          <ul className="space-y-3">
            {past.map((b) => (
              <BookingRow key={b.id} booking={b} {...rowProps} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}