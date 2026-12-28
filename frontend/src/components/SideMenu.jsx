import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Briefcase,
  FileText,
  Heart,
  HelpCircle,
  Inbox,
  Info,
  LogIn,
  LogOut,
  MessageSquare,
  Search,
  ShieldCheck,
  User,
  UserPlus,
  X,
  CalendarDays,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";

function Item({ to, icon: Icon, children, onClick }) {
  return (
    <li>
      <Link
        to={to}
        onClick={onClick}
        className="flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-slate-800 active:bg-slate-100"
      >
        <Icon size={20} className="text-brand-deep" aria-hidden="true" />
        {children}
      </Link>
    </li>
  );
}

function Group({ title, children }) {
  return (
    <section className="mt-5 first:mt-0">
      {title && <h3 className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>}
      <ul>{children}</ul>
    </section>
  );
}

/** Slide-in menu for the header's hamburger button. */
export default function SideMenu({ open, onClose }) {
  const { user, isAuthenticated, isAdmin, logOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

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

  return (
    <div
      className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`}
      aria-hidden={!open}
      {...(open ? {} : { inert: "" })}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-900/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
      />

      <nav
        id="side-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        className={`absolute inset-y-0 right-0 flex w-[82%] max-w-xs flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-2">
          <span className="text-xl font-bold text-brand">CoachFinder</span>
          <button
            id="side-menu-close"
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 active:scale-95"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {isAuthenticated && (
          <p className="truncate px-5 pb-2 text-sm text-slate-500">Signed in as {user.name}</p>
        )}

        <div className="flex-1 overflow-y-auto px-2 py-2">
          <Group>
            <Item to="/coaches" icon={Search} onClick={onClose}>Find a coach</Item>
            <Item to="/join" icon={Briefcase} onClick={onClose}>For coaches</Item>
          </Group>

          {isAuthenticated && (
            <Group title="My account">
              <Item to="/profile" icon={User} onClick={onClose}>Profile</Item>
              <Item to="/saved" icon={Heart} onClick={onClose}>Saved coaches</Item>
              <Item to="/bookings" icon={CalendarDays} onClick={onClose}>My bookings</Item>
              <Item to="/inquiries" icon={Inbox} onClick={onClose}>My inquiries</Item>
              <Item to="/messages" icon={MessageSquare} onClick={onClose}>Messages</Item>
              {user.coachId && <Item to="/coach" icon={Briefcase} onClick={onClose}>Coach dashboard</Item>}
              {isAdmin && <Item to="/admin" icon={ShieldCheck} onClick={onClose}>Admin</Item>}
            </Group>
          )}

          <Group title="About">
            <Item to="/about" icon={Info} onClick={onClose}>About us</Item>
            <Item to="/faq" icon={HelpCircle} onClick={onClose}>FAQ</Item>
            <Item to="/blog" icon={BookOpen} onClick={onClose}>Blog</Item>
          </Group>

          <Group title="Legal">
            <Item to="/legal/terms" icon={FileText} onClick={onClose}>Terms</Item>
            <Item to="/legal/privacy" icon={FileText} onClick={onClose}>Privacy</Item>
            <Item to="/legal/disclaimer" icon={FileText} onClick={onClose}>Disclaimer</Item>
          </Group>
        </div>

        <div className="border-t border-slate-100 p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogOut}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-200 font-semibold text-slate-700 active:scale-95"
            >
              <LogOut size={18} aria-hidden="true" />
              Log out
            </button>
          ) : (
            <div className="flex gap-3">
              <Link
                to="/login"
                onClick={onClose}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-brand-deep/30 font-semibold text-brand-deep active:scale-95"
              >
                <LogIn size={18} aria-hidden="true" />
                Log in
              </Link>
              <Link
                to="/signup"
                onClick={onClose}
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white active:scale-95"
              >
                <UserPlus size={18} aria-hidden="true" />
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
}