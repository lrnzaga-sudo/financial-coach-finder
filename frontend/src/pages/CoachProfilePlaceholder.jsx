import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { COACHES } from "../data/coaches.js";
import BottomTabBar from "../components/BottomTabBar.jsx";

/** Placeholder until the full coach profile is built. */
export default function CoachProfilePlaceholder() {
  const { id } = useParams();
  const coach = COACHES.find((c) => String(c.id) === id);

  return (
    <main className="min-h-dvh px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-32">
      <Link
        to="/coaches"
        className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-brand active:scale-95"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to coaches
      </Link>

      {coach ? (
        <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
          <h1 className="text-xl font-semibold">{coach.name}</h1>
          <p className="mt-1 text-sm text-slate-500">{coach.credentials}</p>
          <p className="mt-4 text-sm text-slate-600">{coach.bio}</p>
          <p className="mt-4 text-sm text-slate-400">Full profile coming soon.</p>
        </div>
      ) : (
        <p className="mt-6 text-slate-500">Coach not found.</p>
      )}

      <BottomTabBar />
    </main>
  );
}