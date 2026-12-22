/* Saved coaches, stored per owner (a user id, or "guest").
   Replace the storage calls with API requests when the backend exists; the
   exported function names are what the UI depends on. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { GUEST, getOwnerId, subscribe as subscribeSession } from "./session.js";
import { track } from "./analyticsService.js";
import { api, apiEnabled, isRemoteId } from "./apiClient.js";

let all = read("favorites", {}); // { [ownerId]: [{ coachId, savedAt }] }
const listeners = new Set();

function build() {
  // Newest first. useSyncExternalStore needs a stable object between changes.
  const items = [...(all[getOwnerId()] ?? [])].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  return { items, ids: new Set(items.map((i) => i.coachId)) };
}

let snapshot = build();

function refresh() {
  snapshot = build();
  listeners.forEach((fn) => fn());
}

function commit(next) {
  all = next;
  write("favorites", all);
  refresh();
}

subscribeSession(refresh);
onExternalChange((key) => {
  if (key === "favorites") {
    all = read("favorites", {});
    refresh();
  }
});

export const getSnapshot = () => snapshot;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Only signed-in clients and coaches that exist on the server are synced. */
const syncsWithServer = (owner, coachId) => apiEnabled && owner !== GUEST && isRemoteId(coachId);

export function addFavorite(coachId, savedAt = new Date().toISOString()) {
  const owner = getOwnerId();
  const current = all[owner] ?? [];
  if (current.some((i) => i.coachId === coachId)) return;
  commit({ ...all, [owner]: [...current, { coachId, savedAt }] });
  track(coachId, "saves");
  if (syncsWithServer(owner, coachId)) {
    api(`/me/favorites/${coachId}`, { method: "PUT" }).catch(() => syncFavorites(owner));
  }
}

export function removeFavorite(coachId) {
  const owner = getOwnerId();
  const current = all[owner] ?? [];
  commit({ ...all, [owner]: current.filter((i) => i.coachId !== coachId) });
  if (syncsWithServer(owner, coachId)) {
    api(`/me/favorites/${coachId}`, { method: "DELETE" }).catch(() => syncFavorites(owner));
  }
}

export function toggleFavorite(coachId) {
  if (snapshot.ids.has(coachId)) removeFavorite(coachId);
  else addFavorite(coachId);
}

export function clearFavorites() {
  const owner = getOwnerId();
  const removed = all[owner] ?? [];
  commit({ ...all, [owner]: [] });
  removed
    .filter((i) => syncsWithServer(owner, i.coachId))
    .forEach((i) => api(`/me/favorites/${i.coachId}`, { method: "DELETE" }).catch(() => {}));
}

/** After sign in or on load: guest saves are merged into the account, then the server list replaces the cache.
    Coaches that only exist locally (approved applications) are kept as they are. */
export async function syncFavorites(userId) {
  if (!apiEnabled) return;
  const guest = all[GUEST] ?? [];
  const guestIds = guest.map((i) => i.coachId).filter(isRemoteId);

  try {
    const res = guestIds.length
      ? await api("/me/favorites/merge", { method: "POST", body: { coachIds: guestIds } })
      : await api("/me/favorites");

    const server = res.meta.ids.map((id) => ({ coachId: id, savedAt: res.meta.savedAt[id] }));
    const localOnly = new Map();
    [...(all[userId] ?? []), ...guest]
      .filter((i) => !isRemoteId(i.coachId))
      .forEach((i) => localOnly.set(i.coachId, i));

    const { [GUEST]: _guest, ...rest } = all;
    commit({ ...rest, [userId]: [...server, ...localOnly.values()] });
  } catch {
    // Offline or server error: keep what is cached.
  }
}

/** Called on sign in / sign up: keeps the earliest save date for duplicates. */
export function mergeGuestFavoritesInto(userId) {
  const guest = all[GUEST] ?? [];
  if (!guest.length) return;
  const merged = new Map((all[userId] ?? []).map((i) => [i.coachId, i]));
  for (const item of guest) {
    const existing = merged.get(item.coachId);
    if (!existing || item.savedAt < existing.savedAt) merged.set(item.coachId, item);
  }
  const { [GUEST]: _guest, ...rest } = all;
  commit({ ...rest, [userId]: [...merged.values()] });
}

export function deleteUserFavorites(userId) {
  const { [userId]: _removed, ...rest } = all;
  commit(rest);
}