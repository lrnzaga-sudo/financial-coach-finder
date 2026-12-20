/* Outbox of emails the backend would send (mock, browser-only).
   Messages carry toRole + toId; the server looks up the address. */

import { read, write, onExternalChange } from "../lib/storage.js";

const MAX_ENTRIES = 200;

const load = () => {
  const stored = read("outbox", []);
  return Array.isArray(stored) ? stored : [];
};

let outbox = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

onExternalChange((key) => {
  if (key === "outbox") {
    outbox = load();
    emit();
  }
});

export const getOutbox = () => outbox;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function queueEmails(messages) {
  const at = new Date().toISOString();
  const entries = messages.map((m) => ({
    id: `mail-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at,
    ...m,
  }));
  outbox = [...entries, ...outbox].slice(0, MAX_ENTRIES);
  write("outbox", outbox);
  emit();
}

export const queueEmail = (message) => queueEmails([message]);