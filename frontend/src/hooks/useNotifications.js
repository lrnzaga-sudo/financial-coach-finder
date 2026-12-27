import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth.js";
import { api, apiEnabled } from "../services/apiClient.js";

const CHANGED = "notifications-changed";
const EMPTY = { data: [], unread: 0 };

export function useNotifications() {
  const { user } = useAuth();
  const userId = apiEnabled ? user?.id : null;
  const [state, setState] = useState({ userId: null, ...EMPTY });

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await api("/me/notifications");
      setState({ userId, ...res });
    } catch {
      /* Keep the last list and try again. */
    }
  }, [userId]);

  useEffect(() => {
    load();
    const timer = setInterval(() => !document.hidden && load(), 30000);
    window.addEventListener(CHANGED, load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED, load);
    };
  }, [load]);

  const markRead = useCallback(async (id) => {
    try {
      await api("/me/notifications/read", { method: "POST", body: id ? { id } : {} });
      window.dispatchEvent(new Event(CHANGED));
    } catch {
      /* It stays unread. */
    }
  }, []);

  const current = userId && state.userId === userId ? state : EMPTY;
  return { items: current.data, unread: current.unread, markRead };
}