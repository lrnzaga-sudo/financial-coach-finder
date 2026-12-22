import { browserTimeZone, dateKeyInZone } from "./timezone.js";

const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/**
 * Pins up to `slots` featured coaches to the top. Which ones is rotated daily so every
 * featured coach gets a turn. Featured coaches beyond the slots keep their normal position.
 */
export function pinFeatured(list, featuredIds, { slots = 3, now = Date.now() } = {}) {
  const featured = list.filter((c) => featuredIds.has(String(c.id)));
  if (featured.length === 0) return list;

  const day = dateKeyInZone(now, browserTimeZone());
  const pinned = [...featured].sort((a, b) => hash(`${day}:${a.id}`) - hash(`${day}:${b.id}`)).slice(0, slots);
  const pinnedIds = new Set(pinned.map((c) => String(c.id)));
  return [...pinned, ...list.filter((c) => !pinnedIds.has(String(c.id)))];
}