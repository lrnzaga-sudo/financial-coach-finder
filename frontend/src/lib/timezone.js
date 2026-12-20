/* Time zone helpers built on Intl only (no extra packages). All stored times
   are UTC instants; zones are applied only for display and slot generation. */

const cache = new Map();
function fmt(tz, key, options) {
  const k = `${tz}|${key}`;
  let f = cache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, ...options });
    cache.set(k, f);
  }
  return f;
}

export const browserTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export function isValidTimeZone(tz) {
  if (typeof tz !== "string" || !tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const PARTS = {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
};

/** Wall-clock parts of an instant in a zone. */
export function partsInZone(ms, tz) {
  const parts = fmt(tz, "parts", PARTS).formatToParts(new Date(ms));
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour") % 24, min: get("minute"), s: get("second") };
}

const offsetMs = (ms, tz) => {
  const p = partsInZone(ms, tz);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(ms / 1000) * 1000;
};

/** Converts a wall-clock time in `tz` to a UTC instant. Returns null if that time doesn't exist (DST gap). */
export function zonedTimeToUtcMs(y, m, d, h, min, tz) {
  const wall = Date.UTC(y, m - 1, d, h, min);
  let ms = wall - offsetMs(wall, tz);
  ms = wall - offsetMs(ms, tz);
  const back = partsInZone(ms, tz);
  if (back.y !== y || back.m !== m || back.d !== d || back.h !== h || back.min !== min) return null;
  return ms;
}

const pad = (n) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" of an instant as seen in `tz`. */
export function dateKeyInZone(ms, tz) {
  const p = partsInZone(ms, tz);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

export const formatTime = (ms, tz) => fmt(tz, "time", { hour: "numeric", minute: "2-digit" }).format(new Date(ms));
export const formatWeekdayShort = (ms, tz) => fmt(tz, "wd", { weekday: "short" }).format(new Date(ms));
export const formatDayNumber = (ms, tz) => fmt(tz, "dn", { day: "numeric" }).format(new Date(ms));
export const formatMonthShort = (ms, tz) => fmt(tz, "mo", { month: "short" }).format(new Date(ms));
export const formatLongDate = (ms, tz) =>
  fmt(tz, "long", { weekday: "long", month: "long", day: "numeric" }).format(new Date(ms));
export const formatDateTimeZoned = (ms, tz) =>
  fmt(tz, "dt", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(ms)
  );

/** "EST", "GMT+8", ... */
export function zoneAbbr(ms, tz) {
  const part = fmt(tz, "abbr", { timeZoneName: "short" })
    .formatToParts(new Date(ms))
    .find((p) => p.type === "timeZoneName");
  return part?.value ?? tz;
}

/** "2026-12-25" -> "Fri, Dec 25, 2026" (no zone shift). */
export const formatDateKey = (key) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(
    new Date(`${key}T12:00:00Z`)
  );

const FALLBACK_ZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Anchorage",
  "Pacific/Honolulu", "America/Toronto", "America/Mexico_City", "America/Sao_Paulo", "Europe/London", "Europe/Paris",
  "Europe/Berlin", "Europe/Madrid", "Europe/Moscow", "Africa/Lagos", "Africa/Johannesburg", "Asia/Dubai",
  "Asia/Kolkata", "Asia/Bangkok", "Asia/Singapore", "Asia/Manila", "Asia/Hong_Kong", "Asia/Tokyo", "Asia/Seoul",
  "Australia/Sydney", "Pacific/Auckland",
];

let baseZones = null;
export function timeZoneOptions(extra = []) {
  if (!baseZones) {
    baseZones = FALLBACK_ZONES;
    try {
      if (typeof Intl.supportedValuesOf === "function") baseZones = Intl.supportedValuesOf("timeZone");
    } catch {
      /* keep fallback */
    }
  }
  return [...new Set(["UTC", ...baseZones, ...extra.filter(isValidTimeZone)])].sort((a, b) => a.localeCompare(b));
}