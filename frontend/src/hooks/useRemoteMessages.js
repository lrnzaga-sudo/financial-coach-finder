import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth.js";
import { api, apiEnabled, isRemoteId } from "../services/apiClient.js";

const LIST_MS = 15000;
const THREAD_MS = 5000;

/** Runs task now and then every ms, pausing while the tab is hidden. */
function usePoll(task, ms) {
  useEffect(() => {
    if (!task) return undefined;
    let stopped = false;
    let timer;
    const tick = async (first) => {
      if (first || !document.hidden) await task().catch(() => {});
      if (!stopped) timer = setTimeout(tick, ms);
    };
    tick(true);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [task, ms]);
}

export function useRemoteList(role) {
  const { user } = useAuth();
  const key = apiEnabled && user && (role === "client" || user.coachId) ? `${user.id}:${role}` : null;
  const [state, setState] = useState({ key: null, items: [] });

  const load = useCallback(async () => {
    const { data } = await api(`/conversations?as=${role}`);
    setState({ key, items: data.filter((c) => c.lastMessageAt) });
  }, [key, role]);
  usePoll(key ? load : null, LIST_MS);

  return key && state.key === key ? state.items : [];
}

export function useRemoteThread(id) {
  const { user } = useAuth();
  const key = apiEnabled && user && id && isRemoteId(id) ? `${user.id}:${id}` : null;
  const [state, setState] = useState({ key: null });
  const cursor = useRef({ key: null, last: 0 });

  const load = useCallback(async () => {
    if (cursor.current.key !== key) cursor.current = { key, last: 0 };
    const after = cursor.current.last;
    try {
      const res = await api(`/conversations/${id}${after ? `?after=${after}` : ""}`);
      if (cursor.current.key !== key) return;
      cursor.current.last = Math.max(cursor.current.last, res.messages.at(-1)?.id ?? 0);
      setState((s) => {
        const old = s.key === key ? (s.messages ?? []) : [];
        const fresh = res.messages.filter((m) => !old.some((o) => o.id === m.id));
        return { key, conversation: res.data, messages: [...old, ...fresh] };
      });
    } catch (err) {
      // Keep what is on screen if a later poll fails.
      setState((s) => (s.key === key && s.conversation ? s : { key, error: err }));
    }
  }, [id, key]);
  usePoll(key ? load : null, THREAD_MS);

  const current = key && state.key === key ? state : {};

  const send = useCallback(
    async (text) => {
      await api(`/conversations/${id}/messages`, { method: "POST", body: { text } });
      await load();
    },
    [id, load]
  );

  const markRead = useCallback(async () => {
    const upTo = cursor.current.last;
    if (!upTo) return;
    try {
      await api(`/conversations/${id}/read`, { method: "POST", body: { upTo } });
      setState((s) => (s.conversation ? { ...s, conversation: { ...s.conversation, unread: 0 } } : s));
    } catch {
      /* The next new message tries again. */
    }
  }, [id]);

  return {
    remote: Boolean(key),
    loading: Boolean(key) && !current.conversation && !current.error,
    conversation: current.conversation ?? null,
    messages: current.messages ?? [],
    unread: current.conversation?.unread ?? 0,
    send,
    markRead,
    error: current.error ?? null,
  };
}
