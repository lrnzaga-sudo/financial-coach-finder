import { zonedTimeToUtcMs, partsInZone, isValidTimeZone } from "./timezone.js";
import { validatePolicy } from "./policy.js";

export const DURATIONS = [30, 45, 60, 90];
export const MAX_WINDOWS_PER_DAY = 4;

/** Monday first. `day` matches Date#getUTCDay (0 = Sunday). */
export const WEEKDAYS = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 0, label: "Sunday" },
];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, "0");

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const fail = (message, field) => Object.assign(new Error(message), { field });

export function defaultWeekly() {
  const weekdays = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
  ];
  const weekly = {};
  for (const { day } of WEEKDAYS) {
    weekly[day] = day >= 1 && day <= 5 ? weekdays.map((w) => ({ ...w })) : [];
  }
  return weekly;
}

/** Returns a cleaned copy of the rules or throws an Error with a `field`. */
export function validateRules(input) {
  if (!isValidTimeZone(input.timezone)) throw fail("Choose a valid time zone.", "timezone");

  const durationMin = Number(input.durationMin);
  if (!DURATIONS.includes(durationMin)) throw fail("Choose a session length.", "durationMin");

  const noticeHours = Number(input.noticeHours);
  if (!Number.isInteger(noticeHours) || noticeHours < 0 || noticeHours > 168) {
    throw fail("Notice must be a whole number from 0 to 168 hours.", "noticeHours");
  }

  const horizonDays = Number(input.horizonDays);
  if (!Number.isInteger(horizonDays) || horizonDays < 7 || horizonDays > 60) {
    throw fail("Booking window must be 7 to 60 days.", "horizonDays");
  }

  const weekly = {};
  for (const { day, label } of WEEKDAYS) {
    const field = `day-${day}`;
    const windows = (input.weekly?.[day] ?? [])
      .map((w) => ({ start: w.start, end: w.end }))
      .sort((a, b) => String(a.start).localeCompare(String(b.start)));

    if (windows.length > MAX_WINDOWS_PER_DAY) {
      throw fail(`${label}: up to ${MAX_WINDOWS_PER_DAY} time ranges.`, field);
    }
    windows.forEach((w, i) => {
      if (!HHMM.test(w.start) || !HHMM.test(w.end)) throw fail(`${label}: enter a start and end time.`, field);
      if (toMinutes(w.end) <= toMinutes(w.start)) throw fail(`${label}: end time must be after start time.`, field);
      if (toMinutes(w.end) - toMinutes(w.start) < durationMin) {
        throw fail(`${label}: each range must fit at least one ${durationMin}-minute session.`, field);
      }
      if (i > 0 && toMinutes(w.start) < toMinutes(windows[i - 1].end)) {
        throw fail(`${label}: time ranges overlap.`, field);
      }
    });
    weekly[day] = windows;
  }

  const enabled = Boolean(input.enabled);
  if (enabled && !Object.values(weekly).some((w) => w.length)) {
    throw fail("Add at least one time range, or turn bookings off.", "weekly");
  }

  const blockedDates = [...new Set(input.blockedDates ?? [])].filter((d) => DATE_KEY.test(d)).sort();

  return {
    enabled,
    timezone: input.timezone,
    durationMin,
    noticeHours,
    horizonDays,
    weekly,
    blockedDates,
    policy: validatePolicy(input.policy),
  };
}

/**
 * Open slots as UTC instants, generated from the coach's weekly hours in the coach's own zone.
 * `booked` is a list of { startMs, endMs } that are already taken.
 */
export function generateSlots(rules, { now = Date.now(), booked = [] } = {}) {
  if (!rules || !rules.enabled) return [];

  const { timezone: tz, durationMin, noticeHours, horizonDays, weekly, blockedDates } = rules;
  const earliest = now + noticeHours * 3600000;
  const latest = now + horizonDays * 86400000;
  const blocked = new Set(blockedDates);
  const today = partsInZone(now, tz);
  const slots = [];

  for (let i = 0; i <= horizonDays; i++) {
    const cal = new Date(Date.UTC(today.y, today.m - 1, today.d + i));
    const y = cal.getUTCFullYear();
    const m = cal.getUTCMonth() + 1;
    const d = cal.getUTCDate();
    if (blocked.has(`${y}-${pad(m)}-${pad(d)}`)) continue;

    for (const w of weekly[cal.getUTCDay()] ?? []) {
      const endMin = toMinutes(w.end);
      for (let s = toMinutes(w.start); s + durationMin <= endMin; s += durationMin) {
        const startMs = zonedTimeToUtcMs(y, m, d, Math.floor(s / 60), s % 60, tz);
        if (startMs === null) continue; // skipped by a DST change
        const endMs = startMs + durationMin * 60000;
        if (startMs < earliest || startMs > latest) continue;
        if (booked.some((b) => b.startMs < endMs && b.endMs > startMs)) continue;
        slots.push({
          startMs,
          endMs,
          startsAt: new Date(startMs).toISOString(),
          endsAt: new Date(endMs).toISOString(),
        });
      }
    }
  }

  return slots.sort((a, b) => a.startMs - b.startMs);
}