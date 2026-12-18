import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, X, RotateCcw } from "lucide-react";
import {
  getApplications,
  subscribe,
  setApplicationStatus,
} from "../data/applications.js";

const STATUSES = ["pending", "approved", "rejected"];

const BADGE = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function ApplicationCard({ app }) {
  return (
    <article className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold text-slate-900">{app.name}</h2>
          <p className="text-sm text-slate-500">
            {app.credential}, {app.credentialBody}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${BADGE[app.status]}`}>
          {app.status}
        </span>
      </header>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Email</dt>
          <dd className="break-all text-slate-900">{app.email}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Phone</dt>
          <dd className="text-slate-900">{app.phone || "Not given"}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">City</dt>
          <dd className="text-slate-900">{app.city}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Rate</dt>
          <dd className="text-slate-900">${app.hourlyRate}/hr</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Certificate no.</dt>
          <dd className="break-all text-slate-900">{app.credentialNumber}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Submitted</dt>
          <dd className="text-slate-900">{formatDate(app.submittedAt)}</dd>
        </div>
      </dl>

      <div>
        <p className="mb-2 text-xs text-slate-500">Specialties</p>
        <div className="flex flex-wrap gap-2">
          {app.specialties.map((s) => (
            <span key={s} className="rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              {s}
            </span>
          ))}
        </div>
      </div>

      <p className="text-sm text-slate-600">
        <span className="text-slate-500">Languages:</span> {app.languages.join(", ")}
        <br />
        <span className="text-slate-500">Sessions:</span> {app.sessionTypes.join(", ")}
        <br />
        <span className="text-slate-500">Photo:</span> {app.photoName ?? "None uploaded"}
      </p>

      <div>
        <p className="mb-1 text-xs text-slate-500">About</p>
        <p className="text-sm leading-relaxed text-slate-700">{app.bio}</p>
      </div>

      {app.status === "pending" ? (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => setApplicationStatus(app.id, "approved")}
            className="flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-600 font-semibold text-white active:scale-95"
          >
            <Check size={18} aria-hidden="true" />
            Approve
          </button>
          <button
            type="button"
            onClick={() => setApplicationStatus(app.id, "rejected")}
            className="flex h-11 items-center justify-center gap-2 rounded-full border border-rose-300 font-semibold text-rose-600 active:scale-95"
          >
            <X size={18} aria-hidden="true" />
            Reject
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setApplicationStatus(app.id, "pending")}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-slate-300 font-semibold text-slate-700 active:scale-95"
        >
          <RotateCcw size={16} aria-hidden="true" />
          Move back to pending
        </button>
      )}
    </article>
  );
}

export default function AdminApplications() {
  const applications = useSyncExternalStore(subscribe, getApplications);
  const [tab, setTab] = useState("pending");

  const shown = applications.filter((a) => a.status === tab);

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <header className="sticky top-0 z-20 space-y-3 bg-lavender/95 px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Back to site"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <h1 className="text-lg font-semibold">Coach applications</h1>
        </div>

        <div role="group" aria-label="Filter by status" className="grid grid-cols-3 gap-2">
          {STATUSES.map((s) => {
            const count = applications.filter((a) => a.status === s).length;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={tab === s}
                onClick={() => setTab(s)}
                className={`min-h-[44px] rounded-full text-sm font-medium capitalize transition active:scale-95 ${
                  tab === s ? "bg-brand text-white" : "bg-white text-slate-700"
                }`}
              >
                {s} ({count})
              </button>
            );
          })}
        </div>
      </header>

      <main className="space-y-4 px-5 pt-3">
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Admin preview. Add login protection before launch, since anyone with this link can approve profiles.
        </p>

        {shown.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">
            No {tab} applications.
          </p>
        ) : (
          shown.map((app) => <ApplicationCard key={app.id} app={app} />)
        )}
      </main>
    </div>
  );
}