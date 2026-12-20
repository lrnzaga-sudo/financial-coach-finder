import { useSyncExternalStore } from "react";
import { getOutbox, subscribe } from "../services/notificationsService.js";

export function useOutbox() {
  return useSyncExternalStore(subscribe, getOutbox, getOutbox);
}