import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import MenuButton from "./MenuButton.jsx";
import NotificationsLink from "./NotificationsLink.jsx";

/** Sticky page header. Tab pages (Saved, Profile) hide the back button. Pass showMenu for the hamburger menu. */
export default function PageHeader({ title, subtitle, fallback = "/", showBack = true, right = null, showMenu = false }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(fallback);
  };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 bg-lavender/95 px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 backdrop-blur">
      {showBack && (
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold text-slate-900">{title}</h1>
        {subtitle && (
          <p className="text-sm text-slate-500" aria-live="polite">
            {subtitle}
          </p>
        )}
      </div>
      {right}
      {showMenu && <NotificationsLink />}
      {showMenu && <MenuButton />}
    </header>
  );
}