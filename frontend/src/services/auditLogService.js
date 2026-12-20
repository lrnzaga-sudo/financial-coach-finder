/* Admin audit trail (mock, browser-only). The backend must write this itself,
   from the authenticated session, and never accept it from the client. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { getSessionUserId } from "./session.js";
import { getSnapshot as getAuth } from "./authService.js";

const MAX_ENTRIES = 500;

const load = () => {
  const stored = read("auditLog", []);
  return Array.isArray(stored) ? stored : [];
};

let entries = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

onExternalChange((key) => {
  if (key === "auditLog") {
    entries = load();
    emit();
  }
});

export const getAuditLog = () => entries;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function logAdminAction({ action, targetType, targetId, targetLabel = "", reason = "" }) {
  const entry = {
    id: `log-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    actorId: getSessionUserId(),
    actorEmail: getAuth().user?.email ?? "",
    action,
    targetType,
    targetId,
    targetLabel,
    reason,
  };
  entries = [entry, ...entries].slice(0, MAX_ENTRIES);
  write("auditLog", entries);
  emit();
}