import { useEffect, useMemo, useState } from "react";
import { COACHES } from "../data/coaches.js";
import { coachFromApplication } from "../lib/coachFromApplication.js";
import { api, apiEnabled } from "../services/apiClient.js";
import { useApplications } from "./useApplications.js";

const withLookup = (coaches, loading = false, error = "") => ({
  coaches,
  loading,
  error,
  getCoach: (id) => coaches.find((c) => String(c.id) === String(id)),
});

/** Every published coach from the server. */
function useServerCoaches() {
  const [state, setState] = useState({ coaches: [], loading: true, error: "" });

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const coaches = [];
      let page = 1;
      let last = 1;
      do {
        const res = await api(`/coaches?per_page=50&page=${page}`, { auth: false, signal: controller.signal });
        coaches.push(...res.data);
        last = res.meta?.lastPage ?? res.meta?.last_page ?? 1;
        page += 1;
      } while (page <= last);
      setState({ coaches, loading: false, error: "" });
    })().catch((err) => {
      if (err.name !== "AbortError") setState({ coaches: [], loading: false, error: err.message });
    });
    return () => controller.abort();
  }, []);

  return useMemo(() => withLookup(state.coaches, state.loading, state.error), [state]);
}

/** Demo mode: static coaches plus approved applications. */
function useLocalCoaches() {
  const { items } = useApplications();

  return useMemo(() => {
    const published = items
      .filter((a) => a.status === "approved")
      .sort((a, b) => new Date(b.reviewedAt ?? 0) - new Date(a.reviewedAt ?? 0))
      .map(coachFromApplication);
    return withLookup([...COACHES, ...published]);
  }, [items]);
}

export const useCoaches = apiEnabled ? useServerCoaches : useLocalCoaches;