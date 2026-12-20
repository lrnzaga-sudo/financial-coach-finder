import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useApplicationCredential } from "../hooks/useCredentials.js";
import {
  CREDENTIAL_TYPES,
  normalizeType,
  reviewApplicationCredential,
  clearApplicationCredential,
} from "../services/credentialsService.js";
import { CredentialStatusBadge } from "./CredentialBadge.jsx";

/** Admin's credential decision inside an application card. Separate from approving the application. */
export default function ApplicationCredentialCheck({ app }) {
  const record = useApplicationCredential(app.id);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const issuer = CREDENTIAL_TYPES.find((t) => t.code === normalizeType(app.credential))?.issuer;
  const status = record?.status;

  const decide = (decision, why = "") => {
    try {
      reviewApplicationCredential(app, decision, why);
      setRejecting(false);
      setReason("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck size={18} className="text-brand" aria-hidden="true" />
          Credential check
        </p>
        {status ? (
          <CredentialStatusBadge status={status} />
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            Not checked
          </span>
        )}
      </div>

      {!status && (
        <p className="text-sm text-slate-600">
          Confirm {app.credential === "Other" ? app.credentialBody : app.credential} no.{" "}
          <span className="font-medium text-slate-900">{app.credentialNumber}</span> with{" "}
          {issuer && app.credential !== "Other" ? issuer : app.credentialBody}.
        </p>
      )}

      {status === "rejected" && record.reason && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">Reason: {record.reason}</p>
      )}

      {rejecting ? (
        <div>
          <label htmlFor={`cred-reason-${app.id}`} className="mb-1.5 block text-sm font-medium text-slate-900">
            Reason
          </label>
          <textarea
            id={`cred-reason-${app.id}`}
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
              type="button"
              onClick={() => decide("rejected", reason)}
              className="flex h-11 flex-1 items-center justify-center rounded-full bg-rose-500 font-semibold text-white active:scale-95"
            >
              {status === "verified" ? "Revoke" : "Reject credential"}
            </button>
            <button
              type="button"
              onClick={() => {
                setRejecting(false);
                setError("");
              }}
              className="h-11 rounded-full bg-lavender px-5 font-semibold text-slate-900 active:scale-95"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== "verified" && (
            <button
              type="button"
              onClick={() => decide("verified")}
              className="flex h-11 flex-1 items-center justify-center rounded-full bg-brand font-semibold text-white active:scale-95"
            >
              Verify credential
            </button>
          )}
          {status !== "rejected" && (
            <button
              type="button"
              onClick={() => setRejecting(true)}
              className="flex h-11 flex-1 items-center justify-center rounded-full bg-lavender font-semibold text-slate-900 active:scale-95"
            >
              {status === "verified" ? "Revoke" : "Reject credential"}
            </button>
          )}
          {status && (
            <button
              type="button"
              onClick={() => clearApplicationCredential(app.id)}
              className="min-h-[44px] px-3 text-sm font-semibold text-slate-500"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {!status && app.status === "pending" && (
        <p className="text-xs text-amber-700">Verify the credential before approving this application.</p>
      )}
    </div>
  );
}