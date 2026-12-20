import { useMemo, useSyncExternalStore } from "react";
import { useAuth } from "./useAuth.js";
import * as availability from "../services/availabilityService.js";
import * as svc from "../services/bookingsService.js";

const useRulesMap = () =>
  useSyncExternalStore(availability.subscribe, availability.getRulesMap, availability.getRulesMap);
const useAllBookings = () => useSyncExternalStore(svc.subscribe, svc.getBookings, svc.getBookings);

export function useCoachRules(coachId) {
  const map = useRulesMap();
  const rules = useMemo(
    () => (coachId == null ? null : availability.resolveRules(map, coachId)),
    [map, coachId]
  );
  return { rules, save: (next) => availability.saveRules(coachId, next) };
}

/** Open slots (UTC instants) for a coach. */
export function useSlots(coachId) {
  const map = useRulesMap();
  const all = useAllBookings();
  return useMemo(() => (coachId == null ? [] : svc.computeSlots(map, all, coachId)), [map, all, coachId]);
}

const split = (list) => {
  const now = Date.now();
  const upcoming = list
    .filter((b) => b.status === "confirmed" && Date.parse(b.endsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = list.filter((b) => !upcoming.includes(b)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return { upcoming, past };
};

export function useMyBookings() {
  const { user } = useAuth();
  const all = useAllBookings();
  return useMemo(() => {
    const mine = user ? all.filter((b) => b.clientId === user.id) : [];
    return { ...split(mine), cancel: (id) => svc.cancelBooking(id, { by: "client" }) };
  }, [all, user]);
}

export function useCoachBookings(coachId) {
  const all = useAllBookings();
  return useMemo(() => {
    const mine = all.filter((b) => String(b.coachId) === String(coachId));
    return {
      ...split(mine),
      cancel: (id, reason) => svc.cancelBooking(id, { by: "coach", reason }),
      markRefunded: svc.markRefunded,
    };
  }, [all, coachId]);
}