import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import PageHeader from "../components/PageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useNotifications } from "../hooks/useNotifications.js";
import { timeAgo } from "../lib/timeAgo.js";

export default function Notifications() {
  const { items, unread, markRead } = useNotifications();

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <PageHeader
        title="Notifications"
        fallback="/profile"
        right={
          unread > 0 && (
            <button type="button" onClick={() => markRead()} className="min-h-[44px] text-sm font-semibold text-brand">
              Mark all read
            </button>
          )
        }
      />
      <main className="space-y-2 px-5">
        {items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications yet"
            message="Messages, bookings and reviews will show up here."
            actionLabel="Find a coach"
            actionTo="/coaches"
          />
        ) : (
          items.map((n) => (
            <Link
              key={n.id}
              to={n.link}
              onClick={() => !n.read && markRead(n.id)}
              className={`block rounded-2xl p-4 shadow-sm ${n.read ? "bg-white/60" : "bg-white"}`}
            >
              <p className={`text-slate-900 ${n.read ? "" : "font-semibold"}`}>{n.title}</p>
              <p className="text-xs text-slate-500">{timeAgo(n.at)}</p>
            </Link>
          ))
        )}
      </main>
    </div>
  );
}