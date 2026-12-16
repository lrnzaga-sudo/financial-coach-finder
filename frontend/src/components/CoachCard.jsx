import { Link } from "react-router-dom";
import { Heart, MapPin, Star, Clock, ArrowRight } from "lucide-react";

/**
 * Coach card. The whole card is tappable through a stretched link (::after),
 * and the save button sits above it with z-10. This keeps the markup valid
 * (no interactive elements nested inside an anchor).
 */
export default function CoachCard({ coach, variant = "default", saved = false, onToggleSave }) {
  const featured = variant === "featured";
  const muted = featured ? "text-violet-200" : "text-slate-500";
  const pill = featured ? "bg-white/15 text-white" : "bg-brand/10 text-brand";
  const location = coach.sessionTypes.includes("in-person") ? coach.city : "Remote";
  const sessionLabel = coach.sessionTypes.includes("remote") ? "Remote" : "In-person";

  return (
    <article
      className={`relative rounded-2xl p-4 shadow-sm transition active:scale-[0.98] ${
        featured ? "bg-brand-deep text-white shadow-lg shadow-brand-deep/30" : "bg-white text-slate-900"
      }`}
    >
      <div className="flex items-start gap-3">
        <img
          src={coach.photo}
          alt={`Portrait of ${coach.name}`}
          loading="lazy"
          className="h-12 w-12 shrink-0 rounded-full bg-slate-200 object-cover"
        />

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">
            <Link
              to={`/coaches/${coach.id}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {coach.name}
            </Link>
          </h3>
          <p className={`line-clamp-2 text-sm ${muted}`}>{coach.credentials}</p>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave?.(coach.id)}
          aria-pressed={saved}
          aria-label={`${saved ? "Unsave" : "Save"} ${coach.name}`}
          className="relative z-10 -mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95"
        >
          <Heart
            size={20}
            aria-hidden="true"
            className={saved ? "fill-current text-rose-400" : featured ? "text-white" : "text-slate-400"}
          />
        </button>
      </div>

      <ul className={`mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs ${muted}`}>
        <li className="flex items-center gap-1">
          <MapPin size={14} aria-hidden="true" />
          {location}
        </li>
        <li className="flex items-center gap-1">
          <Star size={14} aria-hidden="true" className="fill-amber-400 text-amber-400" />
          {coach.rating.toFixed(1)} ({coach.reviewCount})
        </li>
        <li className="flex items-center gap-1">
          <Clock size={14} aria-hidden="true" />
          Replies in {coach.replyTime}
        </li>
      </ul>

      <div className="mt-3 flex flex-wrap gap-2 pb-10">
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${pill}`}>{coach.specialties[0]}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${pill}`}>${coach.hourlyRate}/hr</span>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${pill}`}>{sessionLabel}</span>
      </div>

      {/* Visual arrow only. pointer-events-none lets taps reach the stretched link. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black text-white"
      >
        <ArrowRight size={18} />
      </span>
    </article>
  );
}