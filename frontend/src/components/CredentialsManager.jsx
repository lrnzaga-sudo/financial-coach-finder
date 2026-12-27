import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useCoachCredentials } from "../hooks/useCredentials.js";
import { CREDENTIAL_TYPES } from "../services/credentialsService.js";
import { formatDate } from "../lib/format.js";
import TextField from "./TextField.jsx";
import { CredentialStatusBadge } from "./CredentialBadge.jsx";

const EMPTY = { type: "", otherName: "", number: "", link: "", issuingBody: "" };

export default function CredentialsManager({ coachId, coachName }) {
  const { items, submit, remove, remote } = useCoachCredentials(coachId);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: undefined }));
    setDone(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await submit({ ...form, coachName });
      setForm(EMPTY);
      setErrors({});
      setDone(true);
    } catch (err) {
      setDone(false);
      setErrors({ [err.field || "form"]: err.message });
    }
  };

  const issuer = CREDENTIAL_TYPES.find((t) => t.code === form.type)?.issuer;

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Add a credential</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            An admin checks it against the issuer's records. Your certificate number is never shown publicly.
          </p>
        </div>

        <div>
          <label htmlFor="cred-type" className="mb-1.5 block text-sm font-medium text-slate-900">
            Credential
          </label>
          <select
            id="cred-type"
            value={form.type}
            onChange={update("type")}
            aria-invalid={Boolean(errors.type)}
            aria-describedby={errors.type ? "cred-type-error" : undefined}
            className={`h-14 w-full rounded-full border bg-lavender px-5 text-base text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 ${
              errors.type ? "border-rose-400" : "border-transparent focus:border-brand"
            }`}
          >
            <option value="">Select a credential</option>
            {CREDENTIAL_TYPES.map((t) => (
              <option key={t.code} value={t.code}>
                {t.code === "OTHER" ? t.name : `${t.code}: ${t.name}`}
              </option>
            ))}
          </select>
          {errors.type && (
            <p id="cred-type-error" className="mt-1 px-2 text-xs text-rose-500">
              {errors.type}
            </p>
          )}
        </div>

        {form.type === "OTHER" && (
          <TextField
            variant="filled"
            id="cred-other"
            label="Certification name"
            value={form.otherName}
            onChange={update("otherName")}
            error={errors.otherName}
          />
        )}

        {/* New: only for a real coach account choosing "Other" */}
        {remote && form.type === "OTHER" && (
          <TextField
            variant="filled"
            id="cred-issuer"
            label="Issuing organization"
            value={form.issuingBody}
            onChange={update("issuingBody")}
            error={errors.issuingBody}
          />
        )}

        <TextField
          variant="filled"
          id="cred-number"
          label="Certificate or ID number"
          value={form.number}
          onChange={update("number")}
          error={errors.number}
          help={issuer ? `As issued by ${issuer}.` : undefined}
        />

        {/* Changed: this field now shows only in demo mode */}
        {!remote && (
          <TextField
            variant="filled"
            id="cred-link"
            label="Issuer directory link (optional)"
            type="url"
            inputMode="url"
            value={form.link}
            onChange={update("link")}
            error={errors.link}
            placeholder="https://"
            help="A public lookup page that lists you speeds up review."
          />
        )}

        {errors.form && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {errors.form}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
            Submitted. An admin will review it soon.
          </p>
        )}

        <button
          type="submit"
          className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
        >
          Submit for verification
        </button>
      </form>

      <section aria-labelledby="my-creds" className="space-y-3">
        <h2 id="my-creds" className="font-semibold text-slate-900">
          Your credentials
        </h2>
        {items.length === 0 ? (
          <p className="rounded-3xl bg-white p-5 text-sm text-slate-500 shadow-sm">Nothing submitted yet.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((c) => (
              <li key={c.id} className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{c.label}</p>
                    <p className="text-sm text-slate-500">No. {c.number}</p>
                  </div>
                  <CredentialStatusBadge status={c.status} />
                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Submitted {formatDate(c.submittedAt)}
                  {c.status === "verified" && c.reviewedAt ? ` · Verified ${formatDate(c.reviewedAt)}` : ""}
                </p>

                {c.status === "rejected" && c.reason && (
                  <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
                    Reason: {c.reason}
                  </p>
                )}

                <div className="mt-2 flex items-center gap-1">
                  {c.link && (
                    <a
                      href={c.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-brand"
                    >
                      <ExternalLink size={14} aria-hidden="true" />
                      Directory link
                    </a>
                  )}
                  {confirmId === c.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          remove(c.id);
                          setConfirmId(null);
                        }}
                        className="min-h-[44px] px-2 text-sm font-semibold text-rose-500"
                      >
                        {c.status === "verified" ? "Yes, remove badge" : "Yes, remove"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="min-h-[44px] px-2 text-sm font-semibold text-slate-600"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(c.id)}
                      className="min-h-[44px] px-2 text-sm font-semibold text-slate-500"
                    >
                      {c.status === "rejected" ? "Remove and resubmit" : "Remove"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}