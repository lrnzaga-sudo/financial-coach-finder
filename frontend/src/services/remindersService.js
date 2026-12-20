/* Automated reminders. processReminders() plays the role of a server cron job:
   it scans bookings and queues emails. In-app banners and browser notifications
   are shown only while the app is open. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { getBookings } from "./bookingsService.js";
import { getSessionUserId } from "./session.js";
import { queueEmail } from "./notificationsService.js";
import { reminderEmail, timeUntil } from "../lib/bookingMessages.js";
import { formatDateTimeZoned, zoneAbbr, browserTimeZone } from "../lib/timezone.js";

export const REMINDER_OFFSETS = [
  { key: "24h", ms: 24 * 3600000, label: "24 hours before" },
  { key: "1h", ms: 3600000, label: "1 hour before" },
];
export const DEFAULT_PREFS = { "24h": true, "1h": true, browser: false };

const MAX_LOG = 500;

const load = () => {
  const stored = read("reminders", null);
  return {
    log: Array.isArray(stored?.log) ? stored.log : [],
    prefs: stored?.prefs && typeof stored.prefs === "object" ? stored.prefs : {},
  };
};

let state = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  state = next;
  write("reminders", state);
  emit();
}

onExternalChange((key) => {
  if (key === "reminders") {
    state = load();
    emit();
  }
});

export const getState = () => state;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const prefsFor = (key) => ({ ...DEFAULT_PREFS, ...(state.prefs[key] ?? {}) });

export function setPrefs(userId, patch) {
  commit({ ...state, prefs: { ...state.prefs, [userId]: { ...prefsFor(userId), ...patch } } });
}

export function dismissReminder(id) {
  commit({ ...state, log: state.log.map((e) => (e.id === id ? { ...e, dismissed: true } : e)) });
}

function notifyBrowser(title, body, tag) {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body, tag });
    }
  } catch {
    /* notifications unavailable */
  }
}

/**
 * Queues every reminder that is due. Safe to call repeatedly: each
 * (booking, recipient, offset) is handled once. If several offsets were reached at
 * the same time (e.g. the app was closed), only the closest one is delivered.
 */
export function processReminders(now = Date.now()) {
  const known = new Set(state.log.map((e) => e.id));
  const added = [];

  for (const b of getBookings()) {
    if (b.status !== "confirmed") continue;
    const start = Date.parse(b.startsAt);
    if (now >= start) continue;

    const created = Date.parse(b.createdAt);
    // Only offsets that were still in the future when the booking was made.
    const reached = REMINDER_OFFSETS.filter((o) => start - o.ms <= now && start - o.ms >= created).sort(
      (a, c) => a.ms - c.ms
    );
    if (!reached.length) continue;
    const closest = reached[0];

    for (const role of ["client", "coach"]) {
      const prefs = prefsFor(role === "client" ? b.clientId : `coach:${b.coachId}`);
      for (const o of reached) {
        const id = `${b.id}|${role}|${o.key}`;
        if (known.has(id)) continue;

        const deliver = o === closest && prefs[o.key];
        added.push({
          id,
          bookingId: b.id,
          role,
          offset: o.key,
          at: new Date(now).toISOString(),
          skipped: !deliver,
          dismissed: false,
        });
        if (!deliver) continue;

        queueEmail(reminderEmail(b, role, now));

        if (role === "client" && prefs.browser && b.clientId === getSessionUserId()) {
          const tz = browserTimeZone();
          notifyBrowser(
            `Session with ${b.coachName} in ${timeUntil(start - now)}`,
            `${formatDateTimeZoned(start, tz)} ${zoneAbbr(start, tz)}`,
            id
          );
        }
      }
    }
  }

  if (added.length) commit({ ...state, log: [...state.log, ...added].slice(-MAX_LOG) });
}

/** Reminders to show as banners for this client right now (one per booking, closest offset). */
export function activeReminders(st, bookings, userId, now = Date.now()) {
  if (!userId) return [];
  const byId = new Map(bookings.map((b) => [b.id, b]));
  const perBooking = new Map();

  for (const entry of st.log) {
    if (entry.role !== "client" || entry.skipped || entry.dismissed) continue;
    const booking = byId.get(entry.bookingId);
    if (!booking || booking.clientId !== userId || booking.status !== "confirmed") continue;
    if (Date.parse(booking.startsAt) <= now) continue;
    perBooking.set(entry.bookingId, { entry, booking }); // later log entries (closer offsets) win
  }

  return [...perBooking.values()].sort((a, b) => Date.parse(a.booking.startsAt) - Date.parse(b.booking.startsAt));
}