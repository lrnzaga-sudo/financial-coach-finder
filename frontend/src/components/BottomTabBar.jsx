import { NavLink, useLocation } from "react-router-dom";
import { Home, UserSearch, Bell, User } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { useNotifications } from "../hooks/useNotifications.js";

const TABS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/coaches", label: "Find coach", icon: UserSearch },
  { to: "/notifications", label: "Alerts", icon: Bell },
  // Inquiry history lives under Account, so the tab stays lit on those pages.
  { to: "/profile", label: "Account", icon: User, alsoActiveFor: ["/inquiries"] },
];

/** Docked bottom navigation. Pages add pb-32 so content never hides behind it. */
export default function BottomTabBar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { unread } = useNotifications();

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 border-t border-slate-200 bg-white px-2 pt-1 pb-[max(env(safe-area-inset-bottom),4px)]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif' }} 
    >
      <ul className="flex items-stretch">
        {TABS.map(({ to, label, icon: Icon, end, alsoActiveFor }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className="flex min-h-[52px] flex-col items-center justify-center rounded-2xl transition active:scale-95"
            >
              {({ isActive }) => {
                const active = isActive || Boolean(alsoActiveFor?.some((p) => pathname.startsWith(p)));
                const avatar = to === "/profile" ? user?.avatarUrl : null;
                const badge = to === "/notifications" ? unread : 0;

                return (
                  <span className={`flex flex-col items-center gap-0.5 ${active ? "text-brand" : "text-slate-500"}`}>
                    <span className="relative flex h-[22px] w-[22px] items-center justify-center">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt=""
                          className={`h-[22px] w-[22px] rounded-full object-cover ${active ? "ring-2 ring-brand" : ""}`}
                        />
                      ) : (
                        <Icon size={22} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" className={active ? "fill-brand/20" : ""} />
                      )}
                      {badge > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white"
                        >
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </span>
                    <span className="text-[13px] font-medium leading-none">{label}</span>
                    {badge > 0 && <span className="sr-only">, {badge} unread</span>}
                  </span>
                );
              }}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}