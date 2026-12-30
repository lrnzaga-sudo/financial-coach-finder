import { Link } from "react-router-dom";
import { MapPin, MoreHorizontal, Star, Clock } from "lucide-react";
import { VerifiedCredentials } from "./CredentialBadge.jsx";
import { useImpression } from "../hooks/useTracking.js";

export default function CoachListCard({ coach }) {
  const impressionRef = useImpression(coach.id);
  const profile = `/coaches/${coach.id}`;

  return (
    <article ref={impressionRef} className="relative flex h-full flex-col rounded-xl bg-white p-4 shadow-sm transition duration-150 ease-out active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100">
      <Link to={`${profile}/options`} aria-label={`More options for ${coach.name}`} className="absolute right-1 top-1 z-10 flex h-11 w-11 items-center justify-center rounded-full text-slate-600 focus-visible:ring-2 focus-visible:ring-brand">
        <MoreHorizontal size={20} aria-hidden="true" />
      </Link>

      <div className="flex gap-4">
        <img src={coach.photo} alt={`Portrait of ${coach.name}`} loading="lazy" className="h-20 w-20 shrink-0 rounded-full bg-slate-100 object-cover object-top" />
        <div className="min-w-0 flex-1 text-sm text-slate-600">
          <h4 className="truncate pr-8 text-base font-semibold text-slate-900">
            <Link to={profile} className="focus-visible:outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-brand">
              {coach.name}
            </Link>
          </h4>
          {coach.specialties[0] && <p>{coach.specialties[0]} Coach</p>}
          <p className="flex items-center gap-1">
            <MapPin size={14} aria-hidden="true" />
            <span className="truncate">{coach.city || "Remote"}</span>
          </p>
          <p className="flex items-center gap-1">
            <Star size={14} aria-hidden="true" className="fill-amber-400 text-amber-400" />
            {coach.reviewCount > 0 ? coach.rating.toFixed(1) : "New"}
          </p>
          <VerifiedCredentials coachId={coach.id} compact className="mt-2" />
        </div>
      </div>

      <ul aria-label="Topics" className="mt-2 flex flex-wrap gap-2">
        {coach.specialties.map((topic) => (
          <li key={topic} className="rounded-full bg-brand/10 px-2 py-1 text-xs text-brand-deep">{topic}</li>
        ))}
      </ul>

      <div className="mt-auto flex items-end justify-between gap-2 pt-4">
        <div className="text-sm text-slate-600">
          <p className="text-base font-semibold text-slate-900">${coach.hourlyRate}/hr</p>
          {coach.replyTime && (
            <p className="flex items-center gap-1"><Clock size={14} aria-hidden="true" />Replies in {coach.replyTime}</p>
          )}
        </div>
        <span aria-hidden="true" className="flex h-10 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white">Book</span>
      </div>
    </article>
  );
}