import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, RotateCcw } from "lucide-react";
import { useApplicationCredential } from "../hooks/useCredentials.js";
import ConfirmPanel from "../components/ConfirmPanel.jsx";
import { useApplications } from "../hooks/useApplications.js";
import { useAuth } from "../hooks/useAuth.js";
import { formatDate } from "../lib/format.js";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import StatusChips from "../components/admin/StatusChips.jsx";
import ReasonForm from "../components/admin/ReasonForm.jsx";
import ApplicationCredentialCheck from "../components/ApplicationCredentialCheck.jsx";
import { apiEnabled } from "../services/apiClient.js";

const FILTERS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

const BADGE = {
  pending: "bg-amber-100 text-amber-700",
  approved: "bg-emerald-100 text-emerald-700",
  rejected: "bg-rose-100 text-rose-700",
};

function ApplicationCard({ app, decide, reopen, adminId }) {
  const [rejecting, setRejecting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const localCredential = useApplicationCredential(app.id);

  const verified = apiEnabled ? checked : localCredential?.status === "verified";
  const credentialWarning =
    localCredential?.status === "rejected"
      ? "This applicant's credential was rejected."
      : "This applicant's credential hasn't been verified yet.";

  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const approve = () => {
    setConfirming(false);
    if (!busy) run(() => decide(app.id, "approved", { adminId, credentialVerified: checked }));
  };
  const requestApprove = () => (verified ? approve() : setConfirming(true));
  const reject = async (reason) => {
    if (await run(() => decide(app.id, "rejected", { reason, adminId }))) setRejecting(false);
  };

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

      {!apiEnabled && <ApplicationCredentialCheck app={app} />}
      {apiEnabled && app.status === "pending" && (
        <label className="flex min-h-[44px] items-center gap-3 text-sm text-slate-700">
          <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-5 w-5 accent-brand" />
          I confirmed this certificate with the issuer
        </label>
      )}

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
        <span className="text-slate-500">Photo:</span> 
        {app.photoUrl ? (
          <a href={app.photoUrl} target="_blank" rel="noreferrer" className="font-medium text-brand">View</a>
        ) : (
          app.photoName ?? "None uploaded"
        )}
      </p>

      <div>
        <p className="mb-1 text-xs text-slate-500">About</p>
        <p className="text-sm leading-relaxed text-slate-700">{app.bio}</p>
      </div>

      {app.status !== "pending" && app.reviewedAt && (
        <p className="text-xs text-slate-500">
          {app.status === "approved" ? "Approved" : "Rejected"} on {formatDate(app.reviewedAt)}
        </p>
      )}
      {app.status === "rejected" && app.decisionReason && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">Reason: {app.decisionReason}</p>
      )}

      {app.status === "approved" && (
        <Link
          to={`/coaches/${app.coachId ?? app.id}`}
          className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand"
        >
          View public profile
        </Link>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {app.status === "pending" && confirming ? (
        <ConfirmPanel
          title="Approve without a verified credential?"
          message={`${credentialWarning} Approving lists this coach in the public directory.`}
          confirmLabel="Approve anyway"
          onConfirm={confirmApprove}
          onCancel={() => setConfirming(false)}
        />
      ) : app.status === "pending" ? (
        rejecting ? (
          <ReasonForm
            label="Reason (shown to the applicant)"
            submitLabel="Reject application"
            onSubmit={reject}
            onCancel={() => setRejecting(false)}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={requestApprove}
              className="flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-600 font-semibold text-white active:scale-95"
            >
              <Check size={18} aria-hidden="true" />
              Approve
            </button>
            <button
              type="button"
              onClick={() => setRejecting(true)}
              className="flex h-11 items-center justify-center gap-2 rounded-full border border-rose-300 font-semibold text-rose-600 active:scale-95"
            >
              <X size={18} aria-hidden="true" />
              Reject
            </button>
          </div>
        )
      ) : apiEnabled && app.status === "approved" ? null : (
        <button
          type="button"
          onClick={() => run(reopen)}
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
  const [tab, setTab] = useState("pending");
  const { items, counts, decide, reopen, loading, error } = useApplications(tab);
  const { user } = useAuth();

  const byDate = (a, b) =>
    tab === "pending"
      ? new Date(a.submittedAt) - new Date(b.submittedAt) // oldest first: fair queue
      : new Date(b.submittedAt) - new Date(a.submittedAt);

  const shown = items.filter((a) => a.status === tab).sort(byDate);

  return (
    <AdminLayout title="Coach applications" subtitle="Review each profile before it goes live.">
      <StatusChips label="Filter applications" options={FILTERS} counts={counts} value={tab} onChange={setTab} />

      {error && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {shown.length === 0 ? (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">
          {loading ? "Loading..." : `No ${tab} applications.`}
        </p>
      ) : (
        shown.map((app) => (
          <ApplicationCard key={app.id} app={app} decide={decide} reopen={() => reopen(app.id)} adminId={user?.id ?? null} />
        ))
      )}
    </AdminLayout>
  );
}