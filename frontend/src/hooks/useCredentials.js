import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as svc from "../services/credentialsService.js";
import { api, apiEnabled } from "../services/apiClient.js";
import { useAuth } from "./useAuth.js";

const useStore = () => useSyncExternalStore(svc.subscribe, svc.getSnapshot, svc.getSnapshot);
const newest = (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt);

/** One coach's credentials (all statuses) plus the ones that are verified. */
function useLocalCoachCredentials(coachId) {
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

/** Everything, for the admin review page (browser-only data). */
function useAdminCredentialsLocal() {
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

const fromServer = (c) => ({
  id: c.id,
  coachId: c.coach.id,
  coachName: c.coach.name ?? "Coach",
  type: c.type,
  label: c.label,
  number: c.certificateNumber ?? "",
  link: "",
  status: c.status,
  submittedAt: c.submittedAt,
  reviewedAt: c.reviewedAt,
  reason: c.decisionReason ?? "",
});

/** Admin review queue from the backend. Only a signed-in admin can load it. */
function useAdminCredentialsApi() {
  const [items, setItems] = useState([]);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!apiEnabled) return undefined;
    let cancelled = false;
    (async () => {
      const all = [];
      let page = 1;
      let last = 1;
      do {
        const res = await api(`/admin/credentials?page=${page}`);
        all.push(...res.data);
        last = res.meta?.last_page ?? 1;
        page += 1;
      } while (page <= last && page <= 20);
      if (!cancelled) setItems(all.map(fromServer).sort(newest));
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [version]);

  return useMemo(() => {
    const count = (status) => items.filter((c) => c.status === status).length;
    return {
      items,
      counts: { pending: count("pending"), verified: count("verified"), rejected: count("rejected"), all: items.length },
      review: async (id, decision, reason = "") => {
        if (decision !== "verified" && decision !== "rejected") throw new Error("Invalid decision.");
        const note = reason.trim();
        if (decision === "rejected" && note.length < 5) throw new Error("Add a short reason (at least 5 characters).");
        try {
          await api(`/admin/credentials/${id}/${decision === "verified" ? "verify" : "reject"}`, {
            method: "POST",
            body: decision === "rejected" ? { reason: note } : {},
          });
        } catch (err) {
          throw new Error(err.fields?.reason ?? err.message);
        }
        reload();
      },
    };
  }, [items, reload]);
}

export function useAdminCredentials() {
  const local = useAdminCredentialsLocal();
  const remote = useAdminCredentialsApi();
  return apiEnabled ? remote : local;
}

/** The credential decision attached to one coach application, if the admin has made one. */
export function useApplicationCredential(applicationId) {
  const state = useStore();
  return useMemo(
    () => state.items.find((c) => c.applicationId === applicationId),
    [state, applicationId]
  );
}

export function useCoachCredentials(coachId) {
  const local = useLocalCoachCredentials(coachId);
  const { user } = useAuth();
  const remote = apiEnabled && String(user?.coachId) === String(coachId);
  const [items, setItems] = useState([]);

  const load = useCallback(async () => setItems((await api("/coach/credentials")).data), []);
  useEffect(() => {
    if (remote) load().catch(() => {});
  }, [remote, load]);

  if (!remote) return { ...local, remote };
  return {
    remote,
    items,
    verified: items.filter((c) => c.status === "verified"),
    submit: async ({ type, otherName, number, issuingBody }) => {
      const issuer = svc.CREDENTIAL_TYPES.find((t) => t.code === type)?.issuer;
      try {
        await api("/coach/credentials", {
          method: "POST",
          body: { type, otherName, number: number.trim(), issuingBody: type === "OTHER" ? issuingBody : issuer },
        });
      } catch (err) {
        const [field, message] = Object.entries(err.fields ?? {})[0] ?? ["form", err.message];
        throw Object.assign(new Error(message), { field });
      }
      await load();
    },
    remove: async (id) => {
      await api(`/coach/credentials/${id}`, { method: "DELETE" });
      await load();
    },
  };
}