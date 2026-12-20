/* Who is using the app right now. Anonymous visitors act as "guest", so saving
   coaches and sending inquiries work without an account. When the visitor
   signs in, guest data is merged into the account (see authService). */

import { read, write, onExternalChange } from "../lib/storage.js";

export const GUEST = "guest";

let session = read("session", null); // { userId } or null
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export const getSessionUserId = () => session?.userId ?? null;
export const getOwnerId = () => session?.userId ?? GUEST;

export function setSessionUserId(userId) {
  session = userId ? { userId } : null;
  write("session", session);
  emit();
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// Sign in or out in another tab.
onExternalChange((key) => {
  if (key === "session") {
    session = read("session", null);
    emit();
  }
});
