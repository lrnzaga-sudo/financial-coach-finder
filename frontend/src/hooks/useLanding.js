import { useEffect, useState } from "react";
import { fetchLanding } from "../services/landingService.js";
import { LANDING_FALLBACK } from "../data/landingFallback.js";

const TIMEOUT_MS = 6000;
let cached = null; // keeps the payload while the user moves around the app

/** status: "loading" | "ready" | "fallback". The page can always render `landing`. */
export function useLanding() {
  const [state, setState] = useState(() =>
    cached ? { landing: cached, status: "ready" } : { landing: LANDING_FALLBACK, status: "loading" }
  );

  useEffect(() => {
    if (cached) return undefined;

    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    fetchLanding({ signal: controller.signal })
      .then((data) => {
        cached = data;
        if (active) setState({ landing: data, status: "ready" });
      })
      .catch(() => {
        if (active) setState({ landing: LANDING_FALLBACK, status: "fallback" });
      })
      .finally(() => clearTimeout(timer));

    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return state;
}