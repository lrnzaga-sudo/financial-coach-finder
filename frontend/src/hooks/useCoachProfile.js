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
  // The directory still lists the local mock coaches, so any failure (including a 404
  // from an unseeded database) falls back to the local copy. Once the directory reads
  // from the API, treat a 404 as "not found" again.
  const coach = current.coach ?? local;

  return { coach, loading: remote && !current.coach && !current.error };
}