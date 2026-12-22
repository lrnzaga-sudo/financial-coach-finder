/* Inquiry history. Each record is a snapshot of what the client sent.
   The coach's email is never stored here; the backend resolves it by coachId.
   Replace the storage calls with API requests when the backend exists. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { GUEST, getOwnerId, subscribe as subscribeSession } from "./session.js";
import { track } from "./analyticsService.js";
import { api, apiEnabled } from "./apiClient.js";

let all = read("inquiries", []); // flat list, each record carries its ownerId
const listeners = new Set();

function build() {
  const owner = getOwnerId();
  const items = all
    .filter((i) => i.ownerId === owner)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items };
}

let snapshot = build();

function refresh() {
  snapshot = build();
  listeners.forEach((fn) => fn());
}

function commit(next) {
  all = next;
  write("inquiries", all);
  refresh();
}

subscribeSession(refresh);
onExternalChange((key) => {
  if (key === "inquiries") {
    all = read("inquiries", []);
    refresh();
  }
});

export const getSnapshot = () => snapshot;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const newId = () => `inq-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Update one inquiry that belongs to the current owner. */
function patch(id, change) {
  const owner = getOwnerId();
  commit(all.map((i) => (i.id === id && i.ownerId === owner ? change(i) : i)));
}

export function createInquiry({ coach, name, email, message, serverId = null }) {
  const now = new Date().toISOString();
  const inquiry = {
    id: newId(),
    serverId, // id on the backend, when the message was emailed through the API
    ownerId: getOwnerId(),
    coachId: coach.id,
    // Snapshot, so history still reads correctly if the coach profile changes.
    coachName: coach.name,
    coachPhoto: coach.photo,
    name: name.trim(),
    email: email.trim(),
    message: message.trim(),
    createdAt: now,
    status: "sent",
    history: [{ event: "sent", at: now }],
  };
  commit([inquiry, ...all]);
  track(coach.id, "inquiries");
  return inquiry;
}

/** Client action: mark the conversation as resolved. */
export function closeInquiry(id) {
  const at = new Date().toISOString();
  patch(id, (i) =>
    i.status === "closed" ? i : { ...i, status: "closed", history: [...i.history, { event: "closed", at }] }
  );
}

/** Client action: go back to whatever the status was before it was closed. */
export function reopenInquiry(id) {
  const at = new Date().toISOString();
  patch(id, (i) => {
    if (i.status !== "closed") return i;
    const before = [...i.history].reverse().find((h) => h.event === "sent" || h.event === "replied");
    return { ...i, status: before?.event ?? "sent", history: [...i.history, { event: "reopened", at }] };
  });
}

/** Backend action: the coach replied. The UI only calls this in dev mode. */
export function markReplied(id) {
  const at = new Date().toISOString();
  patch(id, (i) =>
    i.status === "replied" ? i : { ...i, status: "replied", history: [...i.history, { event: "replied", at }] }
  );
}

export function deleteInquiry(id) {
  const owner = getOwnerId();
  const record = all.find((i) => i.id === id && i.ownerId === owner);
  if (apiEnabled && record?.serverId && owner !== GUEST) {
    api(`/me/inquiries/${record.serverId}`, { method: "DELETE" }).catch(() => {});
  }
  commit(all.filter((i) => !(i.id === id && i.ownerId === owner)));
}

/** On sign in: guest inquiries sent with the account's email join its history. */
export function claimGuestInquiries(userId, email) {
  const target = email.trim().toLowerCase();
  let changed = false;
  const next = all.map((i) => {
    if (i.ownerId === GUEST && i.email.trim().toLowerCase() === target) {
      changed = true;
      return { ...i, ownerId: userId };
    }
    return i;
  });
  if (changed) commit(next);
}

export function deleteUserInquiries(userId) {
  commit(all.filter((i) => i.ownerId !== userId));
}

/** Adds inquiries made on other devices to this account's history. Existing local records are kept as they are. */
export async function syncInquiries(userId) {
  if (!apiEnabled) return;
  try {
    const { data } = await api("/me/inquiries");
    const known = new Set(all.filter((i) => i.ownerId === userId && i.serverId).map((i) => i.serverId));
    const added = data
      .filter((i) => !known.has(i.id))
      .map((i) => ({
        id: `srv-${i.id}`,
        serverId: i.id,
        ownerId: userId,
        coachId: i.coach.id,
        coachName: i.coach.name ?? "Coach",
        coachPhoto: i.coach.photoUrl,
        name: i.name,
        email: i.email,
        message: i.message,
        createdAt: i.createdAt,
        status: "sent",
        history: [{ event: "sent", at: i.createdAt }],
      }));
    if (added.length) commit([...added, ...all]);
  } catch {
    // Keep the local history.
  }
}