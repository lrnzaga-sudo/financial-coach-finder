import { NavLink, useLocation } from "react-router-dom";
import { Home, Search, Bookmark, User } from "lucide-react";
import { useFavorites } from "../hooks/useFavorites.js";

const TABS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/coaches", label: "Coaches", icon: Search },
  { to: "/saved", label: "Saved", icon: Bookmark },
  // Inquiry history lives under Profile, so the tab stays lit on those pages.
  { to: "/profile", label: "Profile", icon: User, alsoActiveFor: ["/inquiries"] },
];

/** Fixed bottom navigation. Pages add pb-32 so content never hides behind it. */
export default function BottomTabBar() {
  const { pathname } = useLocation();
  const { count } = useFavorites();

  return (
    <nav
      aria-label="Primary"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
    >
      <ul className="flex justify-around px-2 pt-2">
        {TABS.map(({ to, label, icon: Icon, end, alsoActiveFor }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className="flex min-h-[44px] min-w-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-3 py-1 text-xs font-medium transition active:scale-95"
            >
              {({ isActive }) => {
                const active = isActive || Boolean(alsoActiveFor?.some((p) => pathname.startsWith(p)));
                return (
                  <>
                    <span
                      className={`relative flex h-8 w-14 items-center justify-center rounded-full transition ${
                        active ? "bg-brand/10 text-brand" : "text-slate-500"
                      }`}
                    >
                      <Icon size={22} aria-hidden="true" />
                      {to === "/saved" && count > 0 && (
                        <>
                          <span
                            aria-hidden="true"
                            className="absolute right-2 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white"
                          >
                            {count > 99 ? "99+" : count}
                          </span>
                          <span className="sr-only">{count} saved</span>
                        </>
                      )}
                    </span>
                    <span className={active ? "text-brand" : "text-slate-500"}>{label}</span>
                  </>
                );
              }}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
