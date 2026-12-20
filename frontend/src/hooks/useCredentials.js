import { useMemo, useSyncExternalStore } from "react";
import * as svc from "../services/credentialsService.js";

const useStore = () => useSyncExternalStore(svc.subscribe, svc.getSnapshot, svc.getSnapshot);
const newest = (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt);

/** One coach's credentials (all statuses) plus the ones that are verified. */
export function useCoachCredentials(coachId) {
  const state = useStore();
  return useMemo(() => {
        const items = state.items
      .filter((c) => String(c.coachId) === String(coachId) || c.applicationId === String(coachId))
      .sort(newest);
    return {
      items,
      verified: items.filter((c) => c.status === "verified"),
      submit: (values) => svc.submitCredential({ ...values, coachId }),
      remove: (id) => svc.removeCredential(id, coachId),
    };
  }, [state, coachId]);
}

/** Everything, for the admin review page. */
export function useAdminCredentials() {
  const state = useStore();
  return useMemo(() => {
    const items = [...state.items].sort(newest);
    return {
      items,
      counts: {
        pending: items.filter((c) => c.status === "pending").length,
        verified: items.filter((c) => c.status === "verified").length,
        rejected: items.filter((c) => c.status === "rejected").length,
        all: items.length,
      },
      review: svc.reviewCredential,
    };
  }, [state]);
}

/** The credential decision attached to one coach application, if the admin has made one. */
export function useApplicationCredential(applicationId) {
  const state = useStore();
  return useMemo(
    () => state.items.find((c) => c.applicationId === applicationId),
    [state, applicationId]
  );
}