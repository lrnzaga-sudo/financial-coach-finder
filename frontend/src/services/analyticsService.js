/* Listing analytics counters (mock, browser-only). Stores daily totals only, never who viewed.
   A real backend must record events server-side and bucket days in the coach's time zone. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { browserTimeZone, dateKeyInZone, partsInZone } from "../lib/timezone.js";
import { api, apiEnabled, isRemoteId } from "./apiClient.js";

const KEEP_DAYS = 120;
const METRICS = ["impressions", "views", "saves", "inquiries"];
const pad = (n) => String(n).padStart(2, "0");

const load = () => {
  const stored = read("analytics", {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
};

let counters = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  counters = next;
  write("analytics", counters);
  emit();
}

onExternalChange((key) => {
  if (key === "analytics") {
    counters = load();
    emit();
  }
});

export const getCounters = () => counters;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const EVENT = { impressions: "impression", views: "view", saves: "save" };
const queue = {};
let timer;

/** Groups events so a page of cards sends one request per metric. */
function sendLater(metric, id) {
  (queue[metric] ??= new Set()).add(Number(id));
  clearTimeout(timer);
  timer = setTimeout(() => {
    Object.entries(queue).forEach(([name, ids]) => {
      delete queue[name];
      const all = [...ids];
      for (let i = 0; i < all.length; i += 50) {
        api("/coaches/events", { method: "POST", body: { metric: EVENT[name], ids: all.slice(i, i + 50) } }).catch(() => {});
      }
    });
  }, 500);
}

export function track(coachId, metric, amount = 1) {
  if (coachId == null || !METRICS.includes(metric)) return;
  if (apiEnabled && isRemoteId(coachId)) {
    if (EVENT[metric]) sendLater(metric, coachId); // the server counts inquiries itself
    return;
  }
  const id = String(coachId);
  const key = dateKeyInZone(Date.now(), browserTimeZone());

  const mine = { ...(counters[id] ?? {}) };
  mine[key] = { ...(mine[key] ?? {}), [metric]: (mine[key]?.[metric] ?? 0) + amount };

  const keys = Object.keys(mine).sort();
  keys.slice(0, Math.max(0, keys.length - KEEP_DAYS)).forEach((k) => delete mine[k]);
  commit({ ...counters, [id]: mine });
}

/** Counts at most once per session window, so refreshes and scrolling don't inflate numbers. */
export function trackDeduped(coachId, metric, windowMs = 30 * 60 * 1000) {
  try {
    const k = `coachfinder.seen.${metric}.${coachId}`;
    const last = Number(sessionStorage.getItem(k) || 0);
    if (Date.now() - last < windowMs) return;
    sessionStorage.setItem(k, String(Date.now()));
  } catch {
    /* sessionStorage blocked: count anyway */
  }
  track(coachId, metric);
}

/** Dev helper: 90 days of plausible numbers, trending up. */
export function seedDemoAnalytics(coachId, now = Date.now()) {
  const t = partsInZone(now, browserTimeZone());
  const days = {};
  for (let i = 0; i < 90; i++) {
    const d = new Date(Date.UTC(t.y, t.m - 1, t.d - i));
    const key = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    const wave = 1 + 0.3 * Math.sin(i / 5);
    const growth = 1 + (90 - i) / 180;
    const impressions = Math.round(40 * wave * growth + (i % 7) * 3);
    const views = Math.round(impressions * 0.18);
    const bookings = Math.round(views * 0.06);
    days[key] = {
      impressions,
      views,
      saves: Math.round(views * 0.15),
      inquiries: Math.round(views * 0.12),
      chats: Math.round(views * 0.1),
      bookings,
      value: bookings * 40,
    };
  }
  commit({ ...counters, [String(coachId)]: days });
}

export function clearAnalytics(coachId) {
  const next = { ...counters };
  delete next[String(coachId)];
  commit(next);
}