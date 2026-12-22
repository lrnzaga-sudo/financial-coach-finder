import { MessageCircle } from "lucide-react";
import PageHeader from "../components/PageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ConversationList from "../components/messaging/ConversationList.jsx";
import { useClientConversations } from "../hooks/useMessages.js";

export default function Messages() {
  const { conversations } = useClientConversations();

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <PageHeader title="Messages" fallback="/profile" />
      <main className="px-5">
        {conversations.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="No messages yet"
            message="Start a chat from any coach's profile."
            actionLabel="Find a coach"
            actionTo="/coaches"
          />
        ) : (
          <ConversationList conversations={conversations} viewer="client" hrefFor={(c) => `/messages/${c.id}`} />
        )}
      </main>
    </div>
  );
}