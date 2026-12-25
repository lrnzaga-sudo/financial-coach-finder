/* In-platform messaging (mock, browser-only). One conversation per client + coach pair.
   The backend must authorize every read and write by session, enforce rate limits,
   and only let a coach start a chat with a client who has booked with them. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { getSessionUserId } from "./session.js";
import { getSnapshot as getAuth } from "./authService.js";
import { getBookings } from "./bookingsService.js";
import { queueEmail } from "./notificationsService.js";
import { api, apiEnabled, isRemoteId } from "./apiClient.js";

export const MESSAGE_MAX = 2000;
const RATE = { count: 10, windowMs: 60000 };

const load = () => {
  const stored = read("messages", null);
  return {
    conversations: Array.isArray(stored?.conversations) ? stored.conversations : [],
    messages: Array.isArray(stored?.messages) ? stored.messages : [],
  };
};

let state = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  state = next;
  write("messages", state);
  emit();
}

onExternalChange((key) => {
  if (key === "messages") {
    state = load();
    emit();
  }
});

export const getState = () => state;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const fail = (message) => new Error(message);
const sameCoach = (a, b) => String(a) === String(b);
const newId = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Messages from the other side that `role` has not read yet. */
export function unreadCount(conv, messages, role) {
  const readSeq = role === "client" ? conv.clientReadSeq : conv.coachReadSeq;
  const other = role === "client" ? "coach" : "client";
  return messages.reduce(
    (n, m) => (m.conversationId === conv.id && m.senderRole === other && m.seq > readSeq ? n + 1 : n),
    0
  );
}

function ensure({ coachId, coachName, coachPhoto, clientId, clientName }) {
  const found = state.conversations.find((c) => sameCoach(c.coachId, coachId) && c.clientId === clientId);
  if (found) return found;

  const conversation = {
    id: newId("cv"),
    coachId,
    coachName,
    coachPhoto,
    clientId,
    clientName,
    createdAt: new Date().toISOString(),
    lastMessageAt: null,
    lastPreview: "",
    lastSender: null,
    lastSeq: 0,
    clientReadSeq: 0,
    coachReadSeq: 0,
  };
  commit({ ...state, conversations: [conversation, ...state.conversations] });
  return conversation;
}

/** Client side: opens (or creates) the chat with a coach. */
export function openConversationAsClient(coach) {
  const user = getAuth().user;
  if (!user || !getSessionUserId()) throw fail("Log in to send messages.");
  if (apiEnabled && isRemoteId(coach.id)) {
    return api("/conversations", { method: "POST", body: { coachId: Number(coach.id) } }).then((res) => res.data);
  }
  return ensure({
    coachId: coach.id,
    coachName: coach.name,
    coachPhoto: coach.photo,
    clientId: user.id,
    clientName: user.name,
  });
}

/** Coach side: only for clients who have booked with this coach. */
export function openConversationAsCoach({ coachId, coachName, coachPhoto, clientId, clientName }) {
  // The server works out the coach from the signed-in account and checks the booking.
  if (apiEnabled && isRemoteId(coachId)) {
    return api("/conversations", { method: "POST", body: { clientId: Number(clientId) } }).then((res) => res.data);
  }
  const hasBooking = getBookings().some((b) => sameCoach(b.coachId, coachId) && b.clientId === clientId);
  if (!hasBooking) throw fail("You can only message clients who have booked with you.");
  return ensure({ coachId, coachName, coachPhoto, clientId, clientName });
}

/** as: "client" (must be the signed-in client) or "coach" (mock: the server must verify the coach). */
export function sendMessage({ conversationId, as, text }) {
  const conv = state.conversations.find((c) => c.id === conversationId);
  if (!conv) throw fail("Conversation not found.");
  if (as !== "client" && as !== "coach") throw fail("Invalid sender.");
  if (as === "client" && conv.clientId !== getSessionUserId()) throw fail("You can't send messages here.");

  const body = String(text ?? "").trim();
  if (!body) throw fail("Write a message first.");
  if (body.length > MESSAGE_MAX) throw fail(`Keep messages under ${MESSAGE_MAX} characters.`);

  const now = Date.now();
  const recent = state.messages.filter(
    (m) => m.conversationId === conv.id && m.senderRole === as && now - Date.parse(m.createdAt) < RATE.windowMs
  ).length;
  if (recent >= RATE.count) throw fail("You're sending messages too fast. Wait a moment and try again.");

  const recipient = as === "client" ? "coach" : "client";
  const recipientHadUnread = unreadCount(conv, state.messages, recipient) > 0;

  const seq = conv.lastSeq + 1;
  const message = {
    id: newId("msg"),
    conversationId: conv.id,
    seq,
    senderRole: as,
    text: body,
    createdAt: new Date(now).toISOString(),
  };
  const updated = {
    ...conv,
    lastSeq: seq,
    lastMessageAt: message.createdAt,
    lastPreview: body.replace(/\s+/g, " ").slice(0, 80),
    lastSender: as,
    [as === "client" ? "clientReadSeq" : "coachReadSeq"]: seq,
  };

  commit({
    conversations: state.conversations.map((c) => (c.id === conv.id ? updated : c)),
    messages: [...state.messages, message],
  });

  // One email per burst: skip if the recipient already has unread messages waiting.
  if (!recipientHadUnread) {
    queueEmail({
      toRole: recipient,
      toId: recipient === "client" ? conv.clientId : conv.coachId,
      kind: "message.new",
      conversationId: conv.id,
      subject: `New message from ${as === "client" ? conv.clientName : conv.coachName}`,
      body: "You have a new message on CoachFinder. Open Messages to read and reply.",
    });
  }
  return message;
}

export function markRead(conversationId, as) {
  const conv = state.conversations.find((c) => c.id === conversationId);
  if (!conv) return;
  if (as === "client" && conv.clientId !== getSessionUserId()) return;

  const key = as === "client" ? "clientReadSeq" : "coachReadSeq";
  if (conv[key] >= conv.lastSeq) return;
  commit({
    ...state,
    conversations: state.conversations.map((c) => (c.id === conversationId ? { ...c, [key]: c.lastSeq } : c)),
  });
}