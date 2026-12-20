import { BadgeCheck } from "lucide-react";
import { useCoachCredentials } from "../hooks/useCredentials.js";

const STATUS = {
  pending: { label: "Pending review", cls: "bg-amber-50 text-amber-700" },
  verified: { label: "Verified", cls: "bg-emerald-50 text-emerald-700" },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-600" },
};

export function CredentialStatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

export function VerifiedBadge({ label }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <BadgeCheck size={14} aria-hidden="true" />
      {label}
      <span className="sr-only">verified credential</span>
    </span>
  );
}

/** Public badges for a coach. Renders only admin-verified credentials.
 *  <VerifiedCredentials coachId={coach.id} />            full (profile page)
 *  <VerifiedCredentials coachId={coach.id} compact />    up to 2 badges, no footnote (cards) */
export function VerifiedCredentials({ coachId, className = "", showEmptyNote = false, compact = false }) {
  const { verified } = useCoachCredentials(coachId);

  if (!verified.length) {
    return showEmptyNote && !compact ? (
      <p className={`text-xs text-slate-500 ${className}`}>Credentials not yet verified by CoachFinder.</p>
    ) : null;
  }

  const shown = compact ? verified.slice(0, 2) : verified;

  return (
    <div className={className}>
      <ul aria-label="Verified credentials" className="flex flex-wrap gap-2">
        {shown.map((c) => (
          <li key={c.id}>
            <VerifiedBadge label={c.label} />
          </li>
        ))}
      </ul>
      {!compact && (
        <p className="mt-1.5 text-xs text-slate-500">Checked by CoachFinder against the issuer's records.</p>
      )}
    </div>
  );
}