import { formatDateTimeZoned, zoneAbbr } from "./timezone.js";
import { POLICY_DEFAULT, policySummary, refundLine } from "./policy.js";

const whenIn = (b, tz) => {
  const ms = Date.parse(b.startsAt);
  return `${formatDateTimeZoned(ms, tz)} ${zoneAbbr(ms, tz)}`;
};

export function timeUntil(ms) {
  if (ms < 3600000) return `${Math.max(1, Math.round(ms / 60000))} min`;
  const h = Math.round(ms / 3600000);
  return `${h} hour${h === 1 ? "" : "s"}`;
}

/** Messages are addressed by id. The backend resolves the real email address. */
export function confirmationEmails(b) {
  return [
    {
      toRole: "client",
      toId: b.clientId,
      kind: "booking.confirmed",
      bookingId: b.id,
      subject: `Booked: session with ${b.coachName}`,
      body: `Your ${b.durationMin}-minute session with ${b.coachName} is confirmed for ${whenIn(
        b,
        b.clientTimezone
      )}.\n\n${policySummary(b.policy ?? POLICY_DEFAULT)}`,
    },
    {
      toRole: "coach",
      toId: b.coachId,
      kind: "booking.confirmed",
      bookingId: b.id,
      subject: `New booking from ${b.clientName}`,
      body: `${b.clientName} booked ${b.durationMin} minutes on ${whenIn(b, b.coachTimezone)}.${
        b.note ? `\n\nTheir note: ${b.note}` : ""
      }`,
    },
  ];
}

export function cancellationEmails(b, by) {
  const reason = b.cancelReason ? ` Reason: ${b.cancelReason}` : "";
  return [
    {
      toRole: "client",
      toId: b.clientId,
      kind: "booking.cancelled",
      bookingId: b.id,
      subject: `Cancelled: session with ${b.coachName}`,
      body: `${
        by === "coach" ? `${b.coachName} cancelled` : "You cancelled"
      } your session on ${whenIn(b, b.clientTimezone)}.${by === "coach" ? reason : ""}\n\n${refundLine(
        b.refund,
        "client"
      )}`,
    },
    {
      toRole: "coach",
      toId: b.coachId,
      kind: "booking.cancelled",
      bookingId: b.id,
      subject: `Cancelled: session with ${b.clientName}`,
      body: `${by === "coach" ? "You cancelled" : `${b.clientName} cancelled`} the session on ${whenIn(
        b,
        b.coachTimezone
      )}.\n\n${refundLine(b.refund, "coach")}`,
    },
  ];
}

export function reminderEmail(b, role, now = Date.now()) {
  const until = timeUntil(Date.parse(b.startsAt) - now);
  const client = role === "client";
  return {
    toRole: role,
    toId: client ? b.clientId : b.coachId,
    kind: "booking.reminder",
    bookingId: b.id,
    subject: `Reminder: session with ${client ? b.coachName : b.clientName} in ${until}`,
    body: `Your ${b.durationMin}-minute session starts on ${whenIn(b, client ? b.clientTimezone : b.coachTimezone)}.`,
  };
}