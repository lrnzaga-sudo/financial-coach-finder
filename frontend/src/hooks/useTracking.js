import { useEffect, useRef } from "react";
import { trackDeduped } from "../services/analyticsService.js";

/** Counts one profile view per session window. */
export function useProfileView(coachId) {
  useEffect(() => {
    if (coachId != null) trackDeduped(coachId, "views");
  }, [coachId]);
}

/** Attach the returned ref to a listing card. Counts when at least half of it is on screen. */
export function useImpression(coachId) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || coachId == null || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          trackDeduped(coachId, "impressions");
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [coachId]);

  return ref;
}