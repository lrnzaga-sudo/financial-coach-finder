import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import StaticFooter from "./StaticFooter.jsx";

/** Shared frame for About, FAQ, Blog, and legal pages. */
export default function StaticPageLayout({ title, children }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  return (
    <div className="min-h-dvh bg-lavender">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-lavender/95 px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 backdrop-blur">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <h1 className="truncate text-lg font-semibold">{title}</h1>
      </header>

      <main className="space-y-6 px-5 pb-4">{children}</main>

      <StaticFooter />
    </div>
  );
}

/** White rounded card used for content sections. */
export function ContentCard({ title, children }) {
  return (
    <section className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
      {title && <h2 className="font-semibold text-slate-900">{title}</h2>}
      {children}
    </section>
  );
}