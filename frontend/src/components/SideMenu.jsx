import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen, Briefcase, CalendarDays, ChevronRight, Heart, HelpCircle, Inbox, Info,
  LogIn, LogOut, MessageSquare, Search, ShieldCheck, User, UserPlus, X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { initials } from "../lib/format.js";

function Item({ to, icon: Icon, children, onClick }) {
  return (
    <li>
      <Link to={to} onClick={onClick} className="flex min-h-[52px] items-center gap-3 px-3 text-[15px] font-medium text-slate-800 active:bg-slate-50">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="flex-1">{children}</span>
        <ChevronRight size={16} className="text-slate-400" aria-hidden="true" />
      </Link>
    </li>
  );
}

function Tile({ to, icon: Icon, label, onClick }) {
  return (
    <li>
      <Link to={to} onClick={onClick} className="flex h-full flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm active:scale-95">
        <Icon size={22} className="text-brand" aria-hidden="true" />
        <span className="text-sm font-semibold text-slate-800">{label}</span>
      </Link>
    </li>
  );
}

function Group({ title, children }) {
  return (
    <section>
      <h3 className="px-1 pb-2 text-sm font-semibold text-slate-500">{title}</h3>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm">{children}</ul>
    </section>
  );
}

/** Slide-in menu for the hamburger button. `side` should match where the button is. */
export default function SideMenu({ open, onClose, side = "right" }) {
  const { user, isAuthenticated, isAdmin, logOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const fromLeft = side === "left";

  // Close after navigating anywhere.
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  // While open: Escape closes, the page behind doesn't scroll, and focus returns to the button afterwards.
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.getElementById("side-menu-close")?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open, onClose]);

  const handleLogOut = () => {
    logOut();
    onClose();
    navigate("/");
  };

  const hidden = fromLeft ? "-translate-x-full" : "translate-x-full";
  const showWork = Boolean(user?.coachId) || isAdmin;

  return (
    <div
      className={`fixed inset-y-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 overflow-hidden ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      {...(open ? {} : { inert: "" })}
    >
      <div onClick={onClose} className={`absolute inset-0 bg-slate-900/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />

      <nav
        id="side-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        className={`absolute inset-y-0 flex w-[86%] max-w-sm flex-col bg-lavender shadow-2xl transition-transform duration-300 ease-out ${
          fromLeft ? "left-0 rounded-r-3xl" : "right-0 rounded-l-3xl"
        } ${open ? "translate-x-0" : hidden}`}
      >
        <div className={`bg-gradient-to-br from-brand to-brand-deep px-4 pb-5 pt-[calc(env(safe-area-inset-top)+12px)] text-white ${fromLeft ? "rounded-tr-3xl" : "rounded-tl-3xl"}`}>
          <div className="flex justify-end">
            <button id="side-menu-close" type="button" onClick={onClose} aria-label="Close menu" className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 active:scale-95">
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          {isAuthenticated ? (
            <Link to="/profile" onClick={onClose} className="flex items-center gap-3">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-14 w-14 rounded-full object-cover ring-2 ring-white/60" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-lg font-semibold text-brand">{initials(user.name)}</span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold">{user.name}</span>
                <span className="flex items-center gap-1 text-sm text-white/80">
                  <User size={14} aria-hidden="true" /> View profile
                </span>
              </span>
            </Link>
          ) : (
            <div>
              <p className="text-lg font-semibold">Welcome</p>
              <p className="text-sm text-white/80">Sign in to save coaches and book sessions.</p>
            </div>
          )}
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
          <Link to="/coaches" onClick={onClose} className="flex h-12 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white active:scale-95">
            <Search size={18} aria-hidden="true" /> Find a coach
          </Link>

          {isAuthenticated && (
            <ul className="grid grid-cols-2 gap-3">
              <Tile to="/bookings" icon={CalendarDays} label="My bookings" onClick={onClose} />
              <Tile to="/messages" icon={MessageSquare} label="Messages" onClick={onClose} />
              <Tile to="/saved" icon={Heart} label="Saved coaches" onClick={onClose} />
              <Tile to="/inquiries" icon={Inbox} label="My inquiries" onClick={onClose} />
            </ul>
          )}

          <Group title={showWork ? "Coaching and admin" : "Coaching"}>
            <Item to="/join" icon={Briefcase} onClick={onClose}>For coaches</Item>
            {user?.coachId && <Item to="/coach" icon={Briefcase} onClick={onClose}>Coach dashboard</Item>}
            {isAdmin && <Item to="/admin" icon={ShieldCheck} onClick={onClose}>Admin</Item>}
          </Group>

          <Group title="About">
            <Item to="/about" icon={Info} onClick={onClose}>About us</Item>
            <Item to="/faq" icon={HelpCircle} onClick={onClose}>FAQ</Item>
            <Item to="/blog" icon={BookOpen} onClick={onClose}>Blog</Item>
          </Group>

          <div className="flex justify-center gap-5 text-sm text-slate-500">
            {[["Terms", "terms"], ["Privacy", "privacy"], ["Disclaimer", "disclaimer"]].map(([label, slug]) => (
              <Link key={slug} to={`/legal/${slug}`} onClick={onClose} className="flex min-h-[44px] items-center">
                {label}
              </Link>
            ))}
          </div>
        </div>

        <div className="p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {isAuthenticated ? (
            <button type="button" onClick={handleLogOut} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white font-semibold text-rose-600 shadow-sm active:scale-95">
              <LogOut size={18} aria-hidden="true" /> Log out
            </button>
          ) : (
            <div className="flex gap-3">
              <Link to="/login" onClick={onClose} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand-deep shadow-sm active:scale-95">
                <LogIn size={18} aria-hidden="true" /> Log in
              </Link>
              <Link to="/signup" onClick={onClose} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white active:scale-95">
                <UserPlus size={18} aria-hidden="true" /> Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}