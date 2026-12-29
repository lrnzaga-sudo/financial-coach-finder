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

/** Floating bottom navigation. Pages add pb-32 so content never hides behind it. */
export default function BottomTabBar() {
  const { pathname } = useLocation();
  const { count } = useFavorites();

  return (
    <nav
      aria-label="Primary"
      className="pointer-events-none fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 px-5 pb-[calc(env(safe-area-inset-bottom)+14px)]"
    >
      <ul className="pointer-events-auto flex h-16 items-center justify-around rounded-full bg-white px-3 shadow-[0_8px_30px_rgba(15,23,42,0.14)]">
        {TABS.map(({ to, label, icon: Icon, end, alsoActiveFor }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              title={label}
              className="flex h-12 w-14 items-center justify-center rounded-full transition active:scale-90"
            >
              {({ isActive }) => {
                const active = isActive || Boolean(alsoActiveFor?.some((p) => pathname.startsWith(p)));
                return (
                  <span className={`relative flex ${active ? "text-brand" : "text-slate-500"}`}>
                    <Icon size={26} strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" className={active ? "fill-brand/20" : ""} />
                    <span className="sr-only">{label}</span>
                    {to === "/saved" && count > 0 && (
                      <>
                        <span
                          aria-hidden="true"
                          className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white"
                        >
                          {count > 99 ? "99+" : count}
                        </span>
                        <span className="sr-only">, {count} saved</span>
                      </>
                    )}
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