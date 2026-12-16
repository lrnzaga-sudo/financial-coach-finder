import { NavLink } from "react-router-dom";
import { Home, Search, Bookmark, User } from "lucide-react";

const TABS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/coaches", label: "Coaches", icon: Search },
  { to: "/saved", label: "Saved", icon: Bookmark },
  { to: "/profile", label: "Profile", icon: User },
];

/** Fixed bottom navigation. Pages add pb-32 so content never hides behind it. */
export default function BottomTabBar() {
  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
    >
      <ul className="flex justify-around px-2 pt-2">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className="flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-3 py-1 text-xs font-medium transition active:scale-95"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition ${
                      isActive ? "bg-brand/10 text-brand" : "text-slate-500"
                    }`}
                  >
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className={isActive ? "text-brand" : "text-slate-500"}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}