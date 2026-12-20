import { useMemo, useSyncExternalStore } from "react";
import { useAuth } from "./useAuth.js";
import * as rem from "../services/remindersService.js";
import * as bk from "../services/bookingsService.js";

export function useReminders(now) {
  const { user } = useAuth();
  const state = useSyncExternalStore(rem.subscribe, rem.getState, rem.getState);
  const bookings = useSyncExternalStore(bk.subscribe, bk.getBookings, bk.getBookings);
  const entries = useMemo(
    () => rem.activeReminders(state, bookings, user?.id, now),
    [state, bookings, user, now]
  );
  return { entries, dismiss: rem.dismissReminder };
}

export function useReminderPrefs() {
  const { user } = useAuth();
  const state = useSyncExternalStore(rem.subscribe, rem.getState, rem.getState);
  const prefs = useMemo(() => ({ ...rem.DEFAULT_PREFS, ...(state.prefs[user?.id] ?? {}) }), [state, user]);
  return { prefs, setPrefs: (patch) => user && rem.setPrefs(user.id, patch) };
}