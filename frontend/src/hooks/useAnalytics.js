import { useMemo, useSyncExternalStore } from "react";
import * as analytics from "../services/analyticsService.js";
import * as bookings from "../services/bookingsService.js";
import * as messages from "../services/messagesService.js";
import { buildAnalytics } from "../lib/analytics.js";
import { browserTimeZone } from "../lib/timezone.js";

export function useAnalytics(coachId, days) {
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