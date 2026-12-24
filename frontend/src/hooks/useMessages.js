import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useAuth } from "./useAuth.js";
import * as svc from "../services/messagesService.js";
import { apiEnabled, isRemoteId } from "../services/apiClient.js";
import { useRemoteList, useRemoteThread } from "./useRemoteMessages.js";

const useMessagesState = () => useSyncExternalStore(svc.subscribe, svc.getState, svc.getState);

const byRecent = (a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt);

function summarize(list, messages, role) {
  const conversations = list
    .filter((c) => c.lastSeq > 0)
    .map((c) => ({ ...c, unread: svc.unreadCount(c, messages, role) }))
    .sort(byRecent);
  return { conversations, unreadTotal: conversations.reduce((n, c) => n + c.unread, 0) };
}

/** Server chats plus browser-only ones (all of them in demo mode, local coaches otherwise). */
function merge(remote, local) {
  const kept = local.conversations.filter((c) => !apiEnabled || !isRemoteId(c.coachId));
  const conversations = [...remote, ...kept].sort(byRecent);
  return { conversations, unreadTotal: conversations.reduce((n, c) => n + c.unread, 0) };
}

export function useClientConversations() {
  const { user } = useAuth();
  const state = useMessagesState();
  const remote = useRemoteList("client");
  return useMemo(
    () => merge(remote, summarize(user ? state.conversations.filter((c) => c.clientId === user.id) : [], state.messages, "client")),
    [state, user, remote]
  );
}

export function useCoachConversations(coachId) {
  const state = useMessagesState();
  const remote = useRemoteList("coach");
  return useMemo(
    () =>
      merge(
        remote,
        summarize(state.conversations.filter((c) => String(c.coachId) === String(coachId)), state.messages, "coach")
      ),
    [state, coachId, remote]
  );
}

/** viewer: "client" | "coach". */
export function useThread(conversationId, viewer) {
  const state = useMessagesState();
  const remote = useRemoteThread(conversationId);

  const view = useMemo(() => {
    const conversation = state.conversations.find((c) => c.id === conversationId) ?? null;
    if (!conversation) return { conversation: null, messages: [], unread: 0 };
    return {
      conversation,
      messages: state.messages.filter((m) => m.conversationId === conversationId).sort((a, b) => a.seq - b.seq),
      unread: svc.unreadCount(conversation, state.messages, viewer),
    };
  }, [state, conversationId, viewer]);

  const send = useCallback((text) => svc.sendMessage({ conversationId, as: viewer, text }), [conversationId, viewer]);
  const markRead = useCallback(() => svc.markRead(conversationId, viewer), [conversationId, viewer]);

  return remote.remote ? remote : { ...view, loading: false, send, markRead };
}