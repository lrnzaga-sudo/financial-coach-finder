import { useSyncExternalStore } from "react";
import { getAuditLog, subscribe } from "../services/auditLogService.js";

export function useAuditLog() {
  return useSyncExternalStore(subscribe, getAuditLog, getAuditLog);
}