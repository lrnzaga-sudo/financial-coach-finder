import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ExternalLink, ShieldCheck } from "lucide-react";
import { useAdminCredentials } from "../hooks/useCredentials.js";
import { CREDENTIAL_TYPES } from "../services/credentialsService.js";
import { formatDate } from "../lib/format.js";
import { CredentialStatusBadge } from "../components/CredentialBadge.jsx";

const FILTERS = [
  { key: "pending", label: "Pending" },
  { key: "verified", label: "Verified" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

function ReviewCard({ item, review }) {
  const [mode, setMode] = useState("idle"); // idle | reject
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const issuer = CREDENTIAL_TYPES.find((t) => t.code === item.type)?.issuer;

  const verify = () => review(item.id, "verified");
  const reject = (e) => {
    e.preventDefault();
    try {
      review(item.id, "rejected", reason);
      setMode("idle");
      setReason("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <li className="rounded-3xl bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{item.coachName}</p>
          {item.applicationId && <p className="text-xs text-slate-400">From coach application</p>}
          <p className="text-sm text-slate-600">
            {item.label}
            {issuer && item.type !== "OTHER" ? ` · ${issuer}` : ""}
          </p>
        </div>
        <CredentialStatusBadge status={item.status} />
      </div>

      <dl className="mt-3 space-y-1 rounded-2xl bg-lavender p-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Certificate no.</dt>
          <dd className="font-medium text-slate-900">{item.number}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Submitted</dt>
          <dd className="text-slate-900">{formatDate(item.submittedAt)}</dd>
        </div>
      </dl>

      {item.link && (
        <a
          href={item.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand"
        >
          <ExternalLink size={14} aria-hidden="true" />
          Open issuer directory
        </a>
      )}

      {item.status === "rejected" && item.reason && (
        <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">Reason: {item.reason}</p>
      )}

      {mode === "reject" ? (
        <form onSubmit={reject} noValidate className="mt-3">
          <label htmlFor={`reason-${item.id}`} className="mb-1.5 block text-sm font-medium text-slate-900">
            Reason (shown to the coach)
          </label>
          <textarea
            id={`reason-${item.id}`}
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            className="w-full resize-none rounded-2xl border border-transparent bg-lavender px-4 py-3 text-base text-slate-900 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
          {error && (
            <p role="alert" className="mt-1 text-xs text-rose-500">
              {error}
            </p>
          )}
          <div className="mt-3 flex gap-3">
            <button
              type="submit"
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-rose-500 font-semibold text-white transition active:scale-95"
            >
              {item.status === "verified" ? "Revoke" : "Reject"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("idle");
                setError("");
              }}
              className="h-12 rounded-full bg-lavender px-5 font-semibold text-slate-900 transition active:scale-95"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-3 flex gap-3">
          {item.status !== "verified" && (
            <button
              type="button"
              onClick={verify}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
            >
              Verify
            </button>
          )}
          {item.status !== "rejected" && (
            <button
              type="button"
              onClick={() => setMode("reject")}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-lavender font-semibold text-slate-900 transition active:scale-95"
            >
              {item.status === "verified" ? "Revoke" : "Reject"}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export default function AdminCredentials() {
  const { items, counts, review } = useAdminCredentials();
  const [filter, setFilter] = useState("pending");
  const visible = items.filter((c) => filter === "all" || c.status === filter);

  return (
    <div className="min-h-dvh px-5 pb-10 pt-4">
      <Link
        to="/admin"
        className="-ml-2 flex min-h-[44px] w-fit items-center gap-1 px-2 text-sm font-semibold text-brand"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        Applications
      </Link>

      <header className="mt-1 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand/10 text-brand">
          <ShieldCheck size={22} aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Credential review</h1>
          <p className="text-sm text-slate-500">Check each certificate with its issuer, then decide.</p>
        </div>
      </header>

      <p className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-xs text-amber-700">
        Admin access isn't protected yet. Add authentication before going live.
      </p>

      <div role="group" aria-label="Filter credentials" className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
              filter === f.key ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
            }`}
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-8 text-center text-sm text-slate-500">Nothing here.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((item) => (
            <ReviewCard key={item.id} item={item} review={review} />
          ))}
        </ul>
      )}
    </div>
  );
}