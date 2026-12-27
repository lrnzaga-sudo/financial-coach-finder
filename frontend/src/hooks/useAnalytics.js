import { useMemo, useSyncExternalStore } from "react";
import * as analytics from "../services/analyticsService.js";
import * as bookings from "../services/bookingsService.js";
import * as messages from "../services/messagesService.js";
import { buildAnalytics } from "../lib/analytics.js";
import { browserTimeZone } from "../lib/timezone.js";
import { useEffect, useState } from "react";
import { api, apiEnabled } from "../services/apiClient.js";
import { useAuth } from "./useAuth.js";

function useLocalAnalytics(coachId, days) {
  const counters = useSyncExternalStore(analytics.subscribe, analytics.getCounters, analytics.getCounters);
  const allBookings = useSyncExternalStore(bookings.subscribe, bookings.getBookings, bookings.getBookings);
  const chat = useSyncExternalStore(messages.subscribe, messages.getState, messages.getState);

  return useMemo(
    () =>
      buildAnalytics({
        counters,
        bookings: allBookings,
        conversations: chat.conversations,
        messages: chat.messages,
        coachId,
        days,
        tz: browserTimeZone(),
      }),
    [counters, allBookings, chat, coachId, days]
  );
}

const ZERO = { impressions: 0, views: 0, saves: 0, inquiries: 0, chats: 0, contacts: 0, bookings: 0, value: 0 };

export function useAnalytics(coachId, days) {
  const local = useLocalAnalytics(coachId, days);
  const { user } = useAuth();
  const remote = apiEnabled && String(user?.coachId) === String(coachId);
  const [result, setResult] = useState({ days: null });

  useEffect(() => {
    if (!remote) return undefined;
    let stale = false;
    api(`/coach/analytics?days=${days}`)
      .then(({ data }) => !stale && setResult({ days, data }))
      .catch(() => {});
    return () => {
      stale = true;
    };
  }, [remote, days]);

  if (!remote) return local;
  const data = result.days === days ? result.data : null;
  return { series: data?.series ?? [], totals: data?.totals ?? ZERO, deltas: data?.deltas ?? {} };
}