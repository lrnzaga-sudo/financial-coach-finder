import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck } from "lucide-react";

/**
 * Coach recruitment entry point.
 * variant="banner": the homepage promo card.
 * variant="note":   the small line at the bottom of directory results.
 */
export default function CoachBanner({ variant = "banner" }) {
  if (variant === "note") {
    return (
      <p className="rounded-2xl border border-dashed border-brand/40 bg-white px-4 py-4 text-center text-sm text-slate-600">
        Don't see your name?{" "}
        <Link
          to="/join"
          className="inline-flex min-h-[44px] items-center font-semibold text-brand underline underline-offset-4 active:scale-95"
        >
          Join here
        </Link>
      </p>
    );
  }

  return (
    <section
      aria-labelledby="coach-banner-title"
      className="rounded-3xl bg-brand-deep p-5 text-white shadow-lg shadow-brand-deep/30"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15">
          <BadgeCheck size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 id="coach-banner-title" className="font-semibold">
            Are you a financial coach?
          </h2>
          <p className="mt-1 text-sm text-violet-100">List your profile for free.</p>
        </div>
      </div>
      <Link
        to="/join"
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand-deep transition active:scale-95"
      >
        List my profile
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}