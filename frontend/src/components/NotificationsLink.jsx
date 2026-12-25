import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { useNotifications } from "../hooks/useNotifications.js";
import { apiEnabled } from "../services/apiClient.js";

export default function NotificationsLink() {
  const { isAuthenticated } = useAuth();
  const { unread } = useNotifications();
  if (!apiEnabled || !isAuthenticated) return null;

  return (
    <Link
      to="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
    >
      <Bell size={20} aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}