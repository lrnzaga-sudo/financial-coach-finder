import { useEffect, useMemo, useSyncExternalStore } from "react";
import * as svc from "../data/applications.js";
import { api, apiEnabled } from "../services/apiClient.js";
import { useAdminList } from "./useAdminApi.js";
import { useAuth } from "./useAuth.js";

const CHANGED = "applications:changed";
const PATHS = { approved: "approve", rejected: "reject" };

async function send(id, action, body) {
  await api(`/admin/applications/${id}/${action}`, { method: "POST", body });
  window.dispatchEvent(new Event(CHANGED));
}

const decide = (id, decision, { reason, credentialVerified } = {}) =>
  send(id, PATHS[decision], decision === "approved" ? { credentialVerified } : { reason });

const reopen = (id) => send(id, "reopen");

function useServerApplications(status = "pending") {
  const { user } = useAuth();
  const path = user?.role === "admin" ? "/admin/applications" : null;
  const { items, counts, loading, error, reload } = useAdminList(path, status);

  useEffect(() => {
    window.addEventListener(CHANGED, reload);
    return () => window.removeEventListener(CHANGED, reload);
  }, [reload]);

  return { items, counts: { pending: 0, approved: 0, rejected: 0, ...counts }, loading, error, decide, reopen };
}

function useLocalApplications() {
  const items = useSyncExternalStore(svc.subscribe, svc.getApplications, svc.getApplications);

  return useMemo(() => {
    const count = (status) => items.filter((a) => a.status === status).length;
    return {
      items,
      counts: { pending: count("pending"), approved: count("approved"), rejected: count("rejected"), all: items.length },
      loading: false,
      error: "",
      decide: svc.decideApplication,
      reopen: svc.reopenApplication,
    };
  }, [items]);
}

export const useApplications = apiEnabled ? useServerApplications : useLocalApplications;