import { useMemo } from "react";
import { COACHES } from "../data/coaches.js";
import { coachFromApplication } from "../lib/coachFromApplication.js";
import { useApplications } from "./useApplications.js";

/** Static coaches plus every approved application. Moving an application back to pending unlists it. */
export function useCoaches() {
  const { items } = useApplications();

  return useMemo(() => {
    const published = items
      .filter((a) => a.status === "approved")
      .sort((a, b) => new Date(b.reviewedAt ?? 0) - new Date(a.reviewedAt ?? 0))
      .map(coachFromApplication);

    const coaches = [...COACHES, ...published];
    return {
      coaches,
      getCoach: (id) => coaches.find((c) => String(c.id) === String(id)),
    };
  }, [items]);
}