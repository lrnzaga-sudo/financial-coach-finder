import { useEffect, useState } from "react";
import { fetchCoach } from "../services/coachService.js";
import { useCoaches } from "./useCoaches.js";

/** Numeric ids come from the API. Application ids ("app-1") stay local until applications move to the backend. */
export function useCoachProfile(id) {
  const local = useCoaches().getCoach(id);
  const remote = /^\d+$/.test(id);
  const [result, setResult] = useState({});

  useEffect(() => {
    if (!remote) return undefined;
    const controller = new AbortController();
    fetchCoach(id, { signal: controller.signal })
      .then((coach) => setResult({ id, coach }))
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ id, error });
      });
    return () => controller.abort();
  }, [id, remote]);

  const current = result.id === id ? result : {};
  // A 404 means unlisted, so don't show the local copy. Other errors fall back to it.
  const coach = current.error?.status === 404 ? undefined : current.coach ?? local;

  return { coach, loading: remote && !current.coach && !current.error };
}
