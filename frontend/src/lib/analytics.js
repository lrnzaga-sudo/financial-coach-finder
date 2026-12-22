import { dateKeyInZone, partsInZone } from "./timezone.js";

export const RANGES = [7, 30, 90];

const pad = (n) => String(n).padStart(2, "0");
const blank = () => ({ impressions: 0, views: 0, saves: 0, inquiries: 0, chats: 0, bookings: 0, value: 0 });

/** `count` calendar-day keys ending `skip` days before today, in `tz` (oldest first). */
function dateKeys(now, tz, count, skip = 0) {
  const t = partsInZone(now, tz);
  const keys = [];
  for (let i = count - 1 + skip; i >= skip; i--) {
    const d = new Date(Date.UTC(t.y, t.m - 1, t.d - i));
    keys.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`);
  }
  return keys;
}

const sum = (list) =>
  list.reduce((t, d) => {
    for (const f of Object.keys(blank())) t[f] += d[f] || 0;
    return t;
  }, blank());

/** null = no previous data to compare against. */
const delta = (cur, prev) => (prev === 0 ? (cur === 0 ? 0 : null) : Math.round(((cur - prev) / prev) * 100));

/**
 * Counters hold impressions and profile views (and inquiries). Chats and bookings are derived
 * from the real chat and booking records, so cancelled bookings never inflate the numbers.
 * Counters may also carry demo-only chats/bookings/value from the sample-data button.
 */
export function buildAnalytics({
  counters = {},
  bookings = [],
  conversations = [],
  messages = [],
  coachId,
  days,
  tz,
  now = Date.now(),
}) {
  const id = String(coachId);
  const byKey = new Map();
  const day = (k) => {
    let d = byKey.get(k);
    if (!d) {
      d = blank();
      byKey.set(k, d);
    }
    return d;
  };

  for (const [k, v] of Object.entries(counters[id] ?? {})) {
    const d = day(k);
    for (const f of Object.keys(d)) d[f] += Number(v[f]) || 0;
  }

  for (const b of bookings) {
    if (String(b.coachId) !== id || b.status === "cancelled") continue;
    const d = day(dateKeyInZone(Date.parse(b.createdAt), tz));
    d.bookings += 1;
    d.value += Number(b.price) || 0;
  }

  const mine = new Set(conversations.filter((c) => String(c.coachId) === id).map((c) => c.id));
  for (const m of messages) {
    if (m.seq !== 1 || m.senderRole !== "client" || !mine.has(m.conversationId)) continue;
    day(dateKeyInZone(Date.parse(m.createdAt), tz)).chats += 1;
  }

  const withContacts = (d) => ({ ...d, contacts: d.inquiries + d.chats });
  const windowOf = (skip) => dateKeys(now, tz, days, skip).map((key) => ({ key, ...(byKey.get(key) ?? blank()) }));

  const series = windowOf(0).map(withContacts);
  const totals = withContacts(sum(series));
  const previous = withContacts(sum(windowOf(days)));

  return {
    series,
    totals,
    previous,
    deltas: {
      views: delta(totals.views, previous.views),
      impressions: delta(totals.impressions, previous.impressions),
      saves: delta(totals.saves, previous.saves),
      contacts: delta(totals.contacts, previous.contacts),
      bookings: delta(totals.bookings, previous.bookings),
      value: delta(totals.value, previous.value),
    },
  };
}