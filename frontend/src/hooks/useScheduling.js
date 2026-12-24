import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useAuth } from "./useAuth.js";
import * as availability from "../services/availabilityService.js";
import * as svc from "../services/bookingsService.js";
import { api, apiEnabled, isRemoteId } from "../services/apiClient.js";
import { validateRules } from "../lib/availability.js";

const useRulesMap = () =>
  useSyncExternalStore(availability.subscribe, availability.getRulesMap, availability.getRulesMap);
const useAllBookings = () => useSyncExternalStore(svc.subscribe, svc.getBookings, svc.getBookings);

/* ---- Backend availability ---- */

const remoteOk = (id) => apiEnabled && id != null && isRemoteId(id);

// A short cache lets useCoachRules and useSlots share one request.
const inflight = new Map();
const cachedGet = (path) => {
  const hit = inflight.get(path);
  if (hit && Date.now() - hit.at < 2000) return hit.promise;
  const promise = api(path).then((r) => r.data);
  inflight.set(path, { at: Date.now(), promise });
  promise.catch(() => inflight.delete(path));
  return promise;
};

/** The coach's own full rules when this is their account, otherwise the public rules and open slots. */
function useRemoteAvailability(coachId) {
  const { user } = useAuth();
  const active = remoteOk(coachId);
  const owner = active && user?.coachId != null && String(user.coachId) === String(coachId);
  const path = owner ? "/coach/availability" : `/coaches/${coachId}/availability`;
  const [state, setState] = useState({ path: null, data: undefined });
  const [version, setVersion] = useState(0);

  // Bookings changed (made or cancelled): open slots changed too.
  useEffect(() => {
    if (!active) return undefined;
    return svc.subscribe(() => {
      inflight.clear();
      setVersion((v) => v + 1);
    });
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    cachedGet(path)
      .then((data) => !cancelled && setState({ path, data }))
      .catch(() => !cancelled && setState({ path, data: null }));
    return () => {
      cancelled = true;
    };
  }, [active, path, version]);

  const data = state.path === path ? state.data : undefined;
  return { active, owner, path, data, setState };
}

function useCoachRulesRemote(coachId) {
  const { owner, path, data, setState } = useRemoteAvailability(coachId);

  const rules = useMemo(() => {
    if (data === undefined || data === null) return null;
    if (owner) return data;
    if (!data.enabled) return { enabled: false };
    return {
      enabled: true,
      timezone: data.coachTimezone,
      durationMin: data.durationMin,
      horizonDays: data.horizonDays,
      noticeHours: data.noticeHours,
      policy: data.policy,
    };
  }, [data, owner]);

  const save = async (next) => {
    if (!owner) throw Object.assign(new Error("Only this coach can change these hours."), { field: "form" });
    const clean = validateRules(next);
    try {
      const res = await api("/coach/availability", { method: "PUT", body: clean });
      inflight.clear();
      setState({ path, data: res.data });
    } catch (err) {
      throw Object.assign(new Error(Object.values(err.fields ?? {})[0] ?? err.message), { field: "weekly" });
    }
  };

  return { rules, loaded: data !== undefined, save };
}

function useSlotsRemote(coachId) {
  const { owner, data } = useRemoteAvailability(coachId);
  return useMemo(
    () =>
      !owner && data?.slots
        ? data.slots.map((s) => ({ startMs: Date.parse(s.startsAt), endMs: Date.parse(s.endsAt), startsAt: s.startsAt, endsAt: s.endsAt }))
        : [],
    [data, owner]
  );
}

/** `loaded` is false only while backend rules are still on their way. */
export function useCoachRules(coachId) {
  const map = useRulesMap();
  const remote = useCoachRulesRemote(coachId);
  const rules = useMemo(
    () => (coachId == null ? null : availability.resolveRules(map, coachId)),
    [map, coachId]
  );
  if (remoteOk(coachId)) return remote;
  return { rules, loaded: true, save: (next) => availability.saveRules(coachId, next) };
}

/** Open slots (UTC instants) for a coach. */
export function useSlots(coachId) {
  const map = useRulesMap();
  const all = useAllBookings();
  const remote = useSlotsRemote(coachId);
  const local = useMemo(() => (coachId == null ? [] : svc.computeSlots(map, all, coachId)), [map, all, coachId]);
  return remoteOk(coachId) ? remote : local;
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
  useEffect(() => {
    if (user) svc.syncBookings();
  }, [user?.id]);
  return useMemo(() => {
    const mine = user ? all.filter((b) => b.clientId === user.id) : [];
    return { ...split(mine), cancel: (id) => svc.cancelBooking(id, { by: "client" }) };
  }, [all, user]);
}

export function useCoachBookings(coachId) {
  const all = useAllBookings();
  useEffect(() => {
    if (remoteOk(coachId)) svc.syncBookings();
  }, [coachId]);
  return useMemo(() => {
    const mine = all.filter((b) => String(b.coachId) === String(coachId));
    return {
      ...split(mine),
      cancel: (id, reason) => svc.cancelBooking(id, { by: "coach", reason }),
      markRefunded: svc.markRefunded,
    };
  }, [all, coachId]);
}