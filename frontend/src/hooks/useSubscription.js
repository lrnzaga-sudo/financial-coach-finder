import { useMemo, useSyncExternalStore } from "react";
import * as svc from "../services/subscriptionsService.js";
import { resolveSub } from "../lib/billing.js";
import { entitlements } from "../lib/plans.js";

const useState_ = () => useSyncExternalStore(svc.subscribe, svc.getState, svc.getState);

export function useSubscription(coachId) {
  const state = useState_();

  return useMemo(() => {
    const sub = resolveSub(state.subs[String(coachId)]);
    const invoices = state.invoices
      .filter((i) => String(i.coachId) === String(coachId))
      .sort((a, b) => b.at.localeCompare(a.at));
    return {
      sub,
      invoices,
      entitlements: entitlements(sub.tier),
      changePlan: (options) => svc.changePlan(coachId, options),
      cancel: () => svc.cancelPlan(coachId),
      resume: () => svc.resumePlan(coachId),
      clearPending: () => svc.clearPending(coachId),
    };
  }, [state, coachId]);
}

/** Set of coach ids (as strings) that currently have the Featured plan. */
export function useFeaturedIds() {
  const state = useState_();
  return useMemo(
    () => new Set(Object.keys(state.subs).filter((id) => resolveSub(state.subs[id]).tier === "featured")),
    [state]
  );
}