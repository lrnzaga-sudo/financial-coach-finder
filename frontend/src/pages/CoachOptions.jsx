import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bookmark, Flag, Link2, Share2 } from "lucide-react";
import PageHeader from "../components/PageHeader.jsx";
import { useCoachProfile } from "../hooks/useCoachProfile.js";
import { useFavorites } from "../hooks/useFavorites.js";
import { useAuth } from "../hooks/useAuth.js";
import { api, apiEnabled, isRemoteId } from "../services/apiClient.js";
import { loginPath } from "../lib/nav.js";

const REASONS = [
  ["inappropriate", "Inappropriate"],
  ["fake", "Fake profile or credentials"],
  ["misleading", "Misleading"],
  ["harassment", "Harassment"],
  ["spam", "Spam"],
  ["other", "Something else"],
];

const rowClass = "flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-white px-4 text-left font-medium text-slate-800 shadow-sm active:scale-95";

function ReportCoach({ coachId }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("inappropriate");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState({ busy: false, done: false, error: "" });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ busy: true, done: false, error: "" });
    try {
      await api(`/coaches/${coachId}/reports`, { method: "POST", body: { reason, details: details.trim() } });
      setStatus({ busy: false, done: true, error: "" });
    } catch (err) {
      const message = err.status === 429 ? "Too many reports. Please try again later." : err.message;
      setStatus({ busy: false, done: false, error: message });
    }
  };

  if (status.done) return <p role="status" className="rounded-2xl bg-white p-4 text-sm text-slate-600">Thanks. We'll review your report.</p>;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={`${rowClass} !text-rose-600`}>
        <Flag size={20} aria-hidden="true" /> Report coach
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
      <label htmlFor="report-reason" className="block text-sm font-medium text-slate-900">Why are you reporting this coach?</label>
      <select id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
        {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <textarea rows={3} maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Add details (optional)" aria-label="Report details" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      {status.error && <p role="alert" className="text-sm text-rose-600">{status.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={status.busy} className="h-11 flex-1 rounded-full bg-brand text-sm font-semibold text-white disabled:opacity-60">
          {status.busy ? "Sending..." : "Send report"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button>
      </div>
    </form>
  );
}

export default function CoachOptions() {
  const { id } = useParams();
  const { coach, loading } = useCoachProfile(id);
  const { isSaved, toggle } = useFavorites();
  const { isAuthenticated } = useAuth();
  const [notice, setNotice] = useState("");

  const url = `${window.location.origin}/coaches/${id}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Link copied.");
    } catch {
      setNotice(`Copy this link: ${url}`);
    }
  };

  const share = () => navigator.share({ title: `${coach.name} on CoachFinder`, url }).catch(() => {});

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <PageHeader title="More options" subtitle={coach?.name} fallback={`/coaches/${id}`} />
      <main className="space-y-3 px-5 pt-2">
        {!coach ? (
          <p role="status" className="text-center text-sm text-slate-500">{loading ? "Loading..." : "Coach not found."}</p>
        ) : (
          <>
            {navigator.share && (
              <button type="button" onClick={share} className={rowClass}>
                <Share2 size={20} aria-hidden="true" /> Share profile
              </button>
            )}
            <button type="button" onClick={copy} className={rowClass}>
              <Link2 size={20} aria-hidden="true" /> Copy link
            </button>
            {notice && <p role="status" className="break-all px-1 text-sm text-slate-600">{notice}</p>}
            <button type="button" onClick={() => toggle(coach.id)} className={rowClass}>
              <Bookmark size={20} aria-hidden="true" className={isSaved(coach.id) ? "fill-brand text-brand" : ""} />
              {isSaved(coach.id) ? "Remove from saved" : "Save coach"}
            </button>
            {apiEnabled && isRemoteId(id) &&
              (isAuthenticated ? (
                <ReportCoach coachId={id} />
              ) : (
                <Link to={loginPath(`/coaches/${id}/options`)} className={rowClass}>
                  <Flag size={20} aria-hidden="true" /> Log in to report
                </Link>
              ))}
          </>
        )}
      </main>
    </div>
  );
}