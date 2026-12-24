import { Link, useParams } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import PageHeader from "../components/PageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import MessageThread from "../components/messaging/MessageThread.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useThread } from "../hooks/useMessages.js";

export default function MessageThreadPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { conversation, messages, unread, loading, error, send, markRead } = useThread(id, "client");

  if (loading) {
    return (
      <div className="min-h-dvh bg-lavender">
        <PageHeader title="Messages" fallback="/messages" />
        <p role="status" className="px-5 text-sm text-slate-500">Loading conversation...</p>
      </div>
    );
  }

  if (!conversation || String(conversation.clientId) !== String(user?.id)) {
    return (
      <div className="min-h-dvh bg-lavender">
        <PageHeader title="Messages" fallback="/messages" />
        <main className="px-5">
          <EmptyState
            icon={MessageCircle}
            title="Conversation not found"
            message={error ? `${error.status}: ${error.message}` : "It may have been removed, or it belongs to another account."}
            actionLabel="Back to messages"
            actionTo="/messages"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-lavender">
      <PageHeader
        title={conversation.coachName}
        fallback="/messages"
        right={
          <Link
            to={`/coaches/${conversation.coachId}`}
            className="flex min-h-[44px] shrink-0 items-center text-sm font-semibold text-brand"
          >
            Profile
          </Link>
        }
      />
      <MessageThread
        conversation={conversation}
        messages={messages}
        viewer="client"
        unread={unread}
        onSend={send}
        onRead={markRead}
      />
    </div>
  );
}