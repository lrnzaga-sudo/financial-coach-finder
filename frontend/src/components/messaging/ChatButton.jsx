import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { useAuth } from "../../hooks/useAuth.js";
import { useClientConversations } from "../../hooks/useMessages.js";
import { openConversationAsClient } from "../../services/messagesService.js";
import { loginPath } from "../../lib/nav.js";

/** coach: { id, name, photo } */
export default function ChatButton({ coach, className = "" }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { conversations } = useClientConversations();
  const [error, setError] = useState("");

  const existing = conversations.find((c) => String(c.coachId) === String(coach.id));
  const first = coach.name.split(" ")[0];

  const open = async () => {
    if (!isAuthenticated) return navigate(loginPath(`/coaches/${coach.id}`));
    try {
      setError("");
      const conversation = await openConversationAsClient(coach);
      if (!conversation?.id) throw new Error("Couldn't open the chat.");
      navigate(`/messages/${conversation.id}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={open}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-brand font-semibold text-brand transition active:scale-95"
      >
        <MessageCircle size={18} aria-hidden="true" />
        {existing ? (existing.unread > 0 ? `Continue chat (${existing.unread} new)` : "Continue chat") : `Chat with ${first}`}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-500">
          {error}
        </p>
      )}
    </div>
  );
}