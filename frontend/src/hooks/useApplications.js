import { useMemo, useSyncExternalStore } from "react";
import * as svc from "../data/applications.js";

export function useApplications() {
  const items = useSyncExternalStore(svc.subscribe, svc.getApplications, svc.getApplications);

  return useMemo(() => {
    const count = (status) => items.filter((a) => a.status === status).length;
    return {
      items,
      counts: {
        pending: count("pending"),
        approved: count("approved"),
        rejected: count("rejected"),
        all: items.length,
      },
      decide: svc.decideApplication,
      reopen: svc.reopenApplication,
    };
  }, [items]);
}