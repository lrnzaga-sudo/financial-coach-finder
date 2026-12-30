import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { useImpression } from "../hooks/useTracking.js";

/** Photo-first coach card. The whole tile opens the profile. */
export default function CoachTile({ coach }) {
  const impressionRef = useImpression(coach.id);

  return (
    <article ref={impressionRef} className="relative overflow-hidden rounded-lg bg-white shadow-sm transition active:scale-[0.98]">
      <img src={coach.photo} alt="{Portrait of ${coach.name}}" loading="lazy" className="aspect-square w-full bg-slate-100 object-cover object-top" />

      <div className="p-2 text-center">
        <h4 className="truncate text-sm font-semibold text-slate-900">
          <Link to={`/coaches/${coach.id}`} className="focus-visible:outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">
            {coach.name}
          </Link>
        </h4>
        <p className="flex items-center justify-center gap-1 text-xs text-slate-600">
          <Star size={12} aria-hidden="true" className="fill-amber-400 text-amber-400" />
          <span>{coach.reviewCount > 0 ? coach.rating.toFixed(1) : "New"}</span>
          <span aria-hidden="true">·</span>
          <span>${coach.hourlyRate}/hr</span>
        </p>
        <span aria-hidden="true" className="mt-2 flex h-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">Book</span>
      </div>
    </article>
  );
}