import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { useClientConversations } from "../../hooks/useMessages.js";

/** Header icon with an unread badge. Use it in any PageHeader `right` slot. */
export default function MessagesLink() {
  const { unreadTotal } = useClientConversations();

  return (
    <Link
      to="/messages"
      aria-label={unreadTotal > 0 ? `Messages, ${unreadTotal} unread` : "Messages"}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
    >
      <MessageCircle size={20} aria-hidden="true" />
      {unreadTotal > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
          {unreadTotal}
        </span>
      )}
    </Link>
  );
}