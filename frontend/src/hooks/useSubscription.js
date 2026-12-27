import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as svc from "../services/subscriptionsService.js";
import { resolveSub, quoteChange, FREE } from "../lib/billing.js";
import { api, apiEnabled } from "../services/apiClient.js";
import { entitlements } from "../lib/plans.js";
import { useAuth } from "./useAuth.js";

const useState_ = () => useSyncExternalStore(svc.subscribe, svc.getState, svc.getState);

export function useSubscription(coachId) {
  const state = useState_();
  const { user } = useAuth();
  const remote = apiEnabled && String(user?.coachId) === String(coachId);
  const [server, setServer] = useState(null);
  const [loadError, setLoadError] = useState("");

  const request = useCallback(async (path = "", method = "GET", body) => {
    const { data } = await api(`/coach/subscription${path}`, { method, body });
    setServer(data);
  }, []);

  useEffect(() => {
    if (remote) request().catch((err) => setLoadError(err.message));
  }, [remote, request]);

  return useMemo(() => {
    if (remote) {
      const sub = server?.subscription ?? FREE;
      return {
        remote,
        loaded: Boolean(server),
        loadError,
        sub,
        invoices: server?.invoices ?? [],
        entitlements: entitlements(sub.tier),
        changePlan: async ({ tier, interval }) => {
          const quote = quoteChange(sub, tier, interval);
          await request("", "POST", { tier, interval });
          return quote;
        },
        cancel: () => request("/cancel", "POST"),
        resume: () => request("/resume", "POST"),
        clearPending: () => request("/pending", "DELETE"),
      };
    }
    const sub = resolveSub(state.subs[String(coachId)]);
    return {
      remote,
      loaded: true,
      sub,
      invoices: state.invoices.filter((i) => String(i.coachId) === String(coachId)).sort((a, b) => b.at.localeCompare(a.at)),
      entitlements: entitlements(sub.tier),
      changePlan: (options) => svc.changePlan(coachId, options),
      cancel: () => svc.cancelPlan(coachId),
      resume: () => svc.resumePlan(coachId),
      clearPending: () => svc.clearPending(coachId),
    };
  }, [state, coachId, remote, server, loadError, request]);
}

/** Set of coach ids (as strings) that currently have the Featured plan. */
export function useFeaturedIds() {
  const state = useState_();
  return useMemo(
    () => new Set(Object.keys(state.subs).filter((id) => resolveSub(state.subs[id]).tier === "featured")),
    [state]
  );
}