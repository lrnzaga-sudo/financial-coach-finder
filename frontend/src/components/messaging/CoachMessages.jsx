import { ChevronLeft, Inbox } from "lucide-react";
import { useCoachConversations, useThread } from "../../hooks/useMessages.js";
import ConversationList from "./ConversationList.jsx";
import MessageThread from "./MessageThread.jsx";

/** Coach dashboard "Messages" tab. openId / onOpen are lifted so other tabs can jump into a chat. */
export default function CoachMessages({ coachId, openId, onOpen }) {
  const { conversations } = useCoachConversations(coachId);
  const { conversation, messages, unread, send, markRead } = useThread(openId, "coach");
  const open = conversation && String(conversation.coachId) === String(coachId);

  if (open) {
    return (
      <div>
        <button
          type="button"
          onClick={() => onOpen(null)}
          className="-ml-2 flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-brand"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          All messages
        </button>
        <div className="mt-2 flex min-h-[60dvh] flex-col overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-3">
            <h2 className="truncate font-semibold text-slate-900">{conversation.clientName}</h2>
          </div>
          <MessageThread
            conversation={conversation}
            messages={messages}
            viewer="coach"
            unread={unread}
            onSend={send}
            onRead={markRead}
          />
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="mt-10 flex flex-col items-center text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand shadow-sm">
          <Inbox size={26} aria-hidden="true" />
        </span>
        <p className="mt-3 font-semibold text-slate-900">No messages yet</p>
        <p className="mt-1 text-sm text-slate-500">Client chats will show up here. You can also message a client from Schedule.</p>
      </div>
    );
  }

  return <ConversationList conversations={conversations} viewer="coach" onOpen={onOpen} />;
}