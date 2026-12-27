import { Link } from "react-router-dom";
import { Heart, MapPin, Star, Clock, ArrowRight, DollarSign } from "lucide-react";
import { VerifiedCredentials } from "./CredentialBadge.jsx";
import FeaturedBadge from "./growth/FeaturedBadge.jsx";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { useImpression } from "../hooks/useTracking.js";

/**
 * Coach card styled after a job listing card.
 * The whole card is tappable through a stretched link (::after). The save
 * button sits above it with z-10, so the markup stays valid (no interactive
 * elements nested inside an anchor).
 */
export default function CoachCard({ coach, variant = "default", saved = false, onToggleSave, promoted: promotedProp }) {
  const localPromoted = useFeaturedIds().has(String(coach.id));
  const promoted = promotedProp ?? localPromoted;
  const impressionRef = useImpression(coach.id);
  const featured = variant === "featured";
  const location = coach.sessionTypes.includes("in-person") ? coach.city : "Remote";
  const sessionLabel = coach.sessionTypes.includes("remote") ? "Remote" : "In-person";

  // Placeholder avatars for the stack. Replace with real reviewer photos later.
  const hasReviews = coach.reviewCount > 0;
  const seed =
    typeof coach.id === "number"
      ? coach.id
      : [...String(coach.id)].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const stack = [1, 2, 3].map(
    (offset) => `https://i.pravatar.cc/64?img=${((seed * 3 + offset) % 70) + 1}`
  );

  const surface = featured
    ? "bg-brand-deep text-white shadow-lg shadow-brand-deep/30"
    : "bg-white text-slate-900 shadow-sm";
  const muted = featured ? "text-violet-200" : "text-slate-500";
  const pill = featured ? "bg-white/15 text-white" : "bg-slate-100 text-slate-700";
  const priceIcon = featured ? "bg-white/20 text-emerald-300" : "bg-emerald-100 text-emerald-600";
  const divider = featured ? "border-white/20" : "border-slate-100";
  const avatarRing = featured ? "border-brand-deep" : "border-white";
  const button = featured ? "bg-white text-brand-deep" : "bg-slate-900 text-white";

  return (
    <article
      ref={impressionRef}
      className={`relative rounded-2xl p-4 transition active:scale-[0.98] ${surface} ${
        promoted ? "ring-2 ring-amber-300" : ""
      }`}
    >
      {/* Top row: photo, name, location, save */}
      <div className="flex items-start gap-3">
        <img
          src={coach.photo}
          alt={`Portrait of ${coach.name}`}
          loading="lazy"
          className="h-12 w-12 shrink-0 rounded-full bg-slate-200 object-cover"
        />

        <div className="min-w-0 flex-1">
          {promoted && <FeaturedBadge className="mb-1" />}
          <h3 className="truncate text-base font-semibold">
            <Link
              to={`/coaches/${coach.id}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {coach.name}
            </Link>
          </h3>
          <p className={`mt-0.5 flex items-center gap-1 text-xs ${muted}`}>
            <MapPin size={12} aria-hidden="true" />
            <span>{location}</span>
            <span aria-hidden="true">·</span>
            <Clock size={12} aria-hidden="true" />
            <span>Replies in 
              {coach.replyTime && (
                <>
                  <span aria-hidden="true">·</span>
                  <Clock size={12} aria-hidden="true" />
                  <span>Replies in {coach.replyTime}</span>
                </>
              )}
            </span>
          </p>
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
            className={
              saved
                ? "fill-current text-rose-400"
                : featured
                ? "text-white"
                : "text-slate-400"
            }
          />
        </button>
      </div>

      {/* Title: credential line */}
      <div className="mt-3 line-clamp-2 text-lg font-semibold leading-snug">
        {coach.credentials}
        <VerifiedCredentials coachId={coach.id} compact className="mt-2" />
      </div>

      {/* Pills: rating, session type, specialty */}
      <ul className="mt-3 flex flex-wrap gap-2">
        <li className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${pill}`}>
          <Star size={12} aria-hidden="true" className="fill-amber-400 text-amber-400" />
            {hasReviews ? coach.rating.toFixed(1) : "New"}
        </li>
        <li className={`rounded-full px-3 py-1 text-xs font-medium ${pill}`}>{sessionLabel}</li>
        <li className={`rounded-full px-3 py-1 text-xs font-medium ${pill}`}>
          {coach.specialties[0]}
        </li>
      </ul>

      {/* Price row */}
      <div className="mt-3 flex items-center gap-2">
        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${priceIcon}`}>
          <DollarSign size={14} aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold">
          ${coach.hourlyRate}/hr{" "}
          <span className={`font-normal ${muted}`}>per session</span>
        </p>
      </div>

      {/* Footer: reviewer stack and action button */}
      <div className={`mt-4 flex items-center justify-between gap-3 border-t pt-3 ${divider}`}>
        <div className="flex items-center gap-2">
          {hasReviews ? (
            <>
              <div className="flex -space-x-2">
                {stack.map((src) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className={`h-7 w-7 rounded-full border-2 object-cover ${avatarRing}`}
                  />
                ))}
              </div>
              <span className={`text-xs font-medium ${muted}`}>{coach.reviewCount}+ reviews</span>
            </>
          ) : (
            <span className={`text-xs font-medium ${muted}`}>New on CoachFinder</span>
          )}
        </div>

        {/* Visual button only. pointer-events-none lets taps reach the stretched link. */}
        <span
          aria-hidden="true"
          className={`pointer-events-none flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${button}`}
        >
          Book
          <ArrowRight size={16} />
        </span>
      </div>
    </article>
  );
}