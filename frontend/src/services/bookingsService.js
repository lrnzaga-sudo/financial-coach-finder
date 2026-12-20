/* Bookings (mock, browser-only). A real backend must make "check the slot is free
   and create the booking" a single atomic step, and authorize cancellations server-side. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { getSessionUserId } from "./session.js";
import { getSnapshot as getAuth } from "./authService.js";
import { getRulesMap, resolveRules } from "./availabilityService.js";
import { generateSlots } from "../lib/availability.js";
import { isValidTimeZone } from "../lib/timezone.js";
import { POLICY_DEFAULT, resolvePolicy, sessionPrice, refundOutcome } from "../lib/policy.js";
import { queueEmails } from "./notificationsService.js";
import { confirmationEmails, cancellationEmails } from "./../lib/bookingMessages.js";

const NOTE_MAX = 300;
const MIN_REASON = 5;

const load = () => {
  const stored = read("bookings", []);
  return Array.isArray(stored) ? stored : [];
};

let bookings = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  bookings = next;
  write("bookings", bookings);
  emit();
}

onExternalChange((key) => {
  if (key === "bookings") {
    bookings = load();
    emit();
  }
});

export const getBookings = () => bookings;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const fail = (message, field) => Object.assign(new Error(message), { field });
const newId = () => `bk-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Open slots for a coach, given the current rules and bookings. */
export function computeSlots(rulesMap, allBookings, coachId, now = Date.now()) {
  const rules = resolveRules(rulesMap, coachId);
  const booked = allBookings
    .filter((b) => b.status === "confirmed" && String(b.coachId) === String(coachId))
    .map((b) => ({ startMs: Date.parse(b.startsAt), endMs: Date.parse(b.endsAt) }));
  return generateSlots(rules, { now, booked });
}

export function createBooking({ coach, startsAt, clientTimezone, note = "" }) {
  const userId = getSessionUserId();
  const user = getAuth().user;
  if (!userId || !user) throw fail("Log in to book a session.");

  const text = note.trim();
  if (text.length > NOTE_MAX) throw fail(`Keep your note under ${NOTE_MAX} characters.`, "note");

  // Re-check against fresh data: the slot must still be open.
  const startMs = Date.parse(startsAt);
  const slot = computeSlots(getRulesMap(), bookings, coach.id).find((s) => s.startMs === startMs);
  if (!slot) throw fail("That time is no longer available. Please pick another.");

  const clash = bookings.some(
    (b) =>
      b.clientId === userId &&
      b.status === "confirmed" &&
      Date.parse(b.startsAt) < slot.endMs &&
      Date.parse(b.endsAt) > slot.startMs
  );
  if (clash) throw fail("You already have a session at that time.");

  const rules = resolveRules(getRulesMap(), coach.id);
  const booking = {
    id: newId(),
    coachId: coach.id,
    coachName: coach.name,
    coachPhoto: coach.photo,
    clientId: userId,
    clientName: user.name,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt,
    durationMin: rules.durationMin,
    coachTimezone: rules.timezone,
    clientTimezone: isValidTimeZone(clientTimezone) ? clientTimezone : "UTC",
    note: text,
    // The policy and price in force at booking time are fixed for this booking.
    price: sessionPrice(coach.hourlyRate, rules.durationMin),
    policy: resolvePolicy(rules),
    status: "confirmed",
    createdAt: new Date().toISOString(),
    cancelledAt: null,
    cancelledBy: null,
    cancelReason: "",
    refund: null,
  };
  commit([booking, ...bookings]);
  queueEmails(confirmationEmails(booking));
  return booking;
}

/** by: "client" (own bookings only) or "coach" (reason required). Returns the refund outcome. */
export function cancelBooking(id, { by = "client", reason = "" } = {}) {
  const current = bookings.find((b) => b.id === id);
  if (!current) throw fail("Booking not found.");
  if (current.status !== "confirmed") throw fail("This booking is already cancelled.");
  if (Date.parse(current.startsAt) <= Date.now()) throw fail("This session has already started.");
  if (by === "client" && current.clientId !== getSessionUserId()) {
    throw fail("You can only cancel your own bookings.");
  }

  const note = reason.trim();
  if (by === "coach" && note.length < MIN_REASON) {
    throw fail(`Add a short reason (at least ${MIN_REASON} characters).`, "reason");
  }

  const outcome = refundOutcome(
    { startsAt: current.startsAt, price: current.price ?? 0, policy: current.policy ?? POLICY_DEFAULT },
    by
  );
  const refund = {
    percent: outcome.percent,
    amount: outcome.amount,
    status: outcome.amount > 0 ? "owed" : "none",
  };

  const cancelled = {
    ...current,
    status: "cancelled",
    cancelledAt: new Date().toISOString(),
    cancelledBy: by,
    cancelReason: by === "coach" ? note : "",
    refund,
  };
  commit(bookings.map((b) => (b.id === id ? cancelled : b)));
  queueEmails(cancellationEmails(cancelled, by));
  return refund;
}

/** Coach confirms they paid the refund back. */
export function markRefunded(id) {
  const current = bookings.find((b) => b.id === id);
  if (!current || current.refund?.status !== "owed") throw fail("No refund is owed for this booking.");
  commit(
    bookings.map((b) =>
      b.id === id ? { ...b, refund: { ...b.refund, status: "refunded", refundedAt: new Date().toISOString() } } : b
    )
  );
}