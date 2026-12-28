import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BadgeCheck, Flag, Lock } from "lucide-react";
import { useCoachReviews } from "../hooks/useCoachReviews.js";
import { loginPath } from "../lib/nav.js";
import { useAuth } from "../hooks/useAuth.js";
import { apiEnabled, isRemoteId } from "../services/apiClient.js";
import { reportReview } from "../services/moderationApi.js";
import { formatDate } from "../lib/format.js";
import { REVIEW_MAX } from "../services/reviewsService.js";
import { Stars, StarInput } from "./StarRating.jsx";

const REPORT_REASONS = [
  ["inappropriate", "Inappropriate"],
  ["fake", "Fake or not a real client"],
  ["misleading", "Misleading"],
  ["harassment", "Harassment"],
  ["spam", "Spam"],
  ["other", "Something else"],
];

/** Lets a signed-in client flag someone else's review for the admins. */
function ReportReview({ reviewId }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("inappropriate");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState({ busy: false, done: false, error: "" });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ busy: true, done: false, error: "" });
    try {
      await reportReview(reviewId, { reason, details: details.trim() });
      setStatus({ busy: false, done: true, error: "" });
    } catch (err) {
      setStatus({ busy: false, done: false, error: err.message });
    }
  };

  if (status.done) return <p className="mt-1 text-sm text-slate-500">Thanks. We'll take a look.</p>;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-1 inline-flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-slate-500">
        <Flag size={14} aria-hidden="true" />
        Report
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-2 space-y-2 rounded-xl bg-lavender p-3">
      <label className="block text-sm font-medium text-slate-700" htmlFor={`report-reason-${reviewId}`}>
        Why are you reporting this review?
      </label>
      <select id={`report-reason-${reviewId}`} value={reason} onChange={(e) => setReason(e.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
        {REPORT_REASONS.map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <textarea
        rows={2}
        maxLength={500}
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Add details (optional)"
        aria-label="Report details"
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
      />
      {status.error && <p role="alert" className="text-sm text-rose-600">{status.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={status.busy} className="h-11 flex-1 rounded-full bg-brand text-sm font-semibold text-white">
          {status.busy ? "Sending..." : "Send report"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700">
          Cancel
        </button>
      </div>
    </form>
  );
}

function ReviewForm({ existing, submit, onDone }) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.text ?? "");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await submit({ rating, text });
      onDone?.();
    } catch (err) {
      setErrors({ [err.field || "form"]: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <p className="text-sm font-medium text-slate-900">
        {existing ? "Edit your review" : "Rate your experience"}
      </p>
      <StarInput
        value={rating}
        onChange={(n) => {
          setRating(n);
          setErrors((er) => ({ ...er, rating: undefined }));
        }}
        error={errors.rating}
      />

      <label htmlFor="review-text" className="mb-1.5 mt-3 block text-sm font-medium text-slate-900">
        Your review
      </label>
      <textarea
        id="review-text"
        rows={4}
        maxLength={REVIEW_MAX}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setErrors((er) => ({ ...er, text: undefined }));
        }}
        aria-invalid={Boolean(errors.text)}
        aria-describedby={errors.text ? "review-text-error" : undefined}
        placeholder="What was it like working with this coach?"
        className={`w-full resize-none rounded-xl border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
          errors.text ? "border-rose-400" : "border-slate-200 focus:border-brand"
        }`}
      />
      {errors.text && (
        <p id="review-text-error" className="mt-1 text-xs text-rose-500">
          {errors.text}
        </p>
      )}
      {errors.form && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {errors.form}
        </p>
      )}

      <div className="mt-4 flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
        >
          {existing ? "Save changes" : "Post review"}
        </button>
        {existing && (
          <button
            type="button"
            onClick={onDone}
            className="h-12 rounded-full bg-lavender px-5 font-semibold text-slate-900 transition active:scale-95"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Gate({ eligibility }) {
  const { pathname, search } = useLocation();
  const copy = {
    "signed-out": "Log in to rate a coach you've had a session with.",
    "no-booking": "Only clients who have had a session with this coach can rate them.",
    "not-completed": "You can rate this coach after your session ends.",
    "no-contact": "Only clients who have had a session with this coach can rate them.",
    "awaiting-reply": "You can review once this coach has replied to your message.",
    "too-soon": "You can review this coach a little while after you contact them.",
  }[eligibility];

  return (
    <div className="mt-4 flex items-start gap-3 rounded-2xl bg-lavender p-4 text-sm text-slate-600">
      <Lock size={18} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
      <div>
        <p>{copy}</p>
        {eligibility === "signed-out" && (
          <Link
            to={loginPath(pathname + search)}
            className="mt-1 inline-flex min-h-[44px] items-center font-semibold text-brand"
          >
            Log in
          </Link>
        )}
      </div>
    </div>
  );
}

/** Drop into a coach profile: <ReviewsSection coachId={coach.id} /> */
export default function ReviewsSection({ coachId }) {
  const { reviews, count, average, distribution, myReview, eligibility, canReview, submit, remove } =
    useCoachReviews(coachId);
  const [editing, setEditing] = useState(false);
  const { isAuthenticated } = useAuth();
  const canReport = apiEnabled && isRemoteId(coachId) && isAuthenticated;

  return (
    <section aria-labelledby="reviews-title" className="mt-6">
      <h2 id="reviews-title" className="font-semibold text-slate-900">
        Client reviews
      </h2>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
        <BadgeCheck size={14} className="text-brand" aria-hidden="true" />
        Only clients who have been in contact with the coach can leave reviews.
      </p>

      {count > 0 ? (
        <div className="mt-3 flex items-center gap-5 rounded-2xl bg-lavender p-4">
          <div className="text-center">
            <p className="text-4xl font-bold text-slate-900">{average.toFixed(1)}</p>
            <Stars value={average} size={14} />
            <p className="mt-1 text-xs text-slate-500">
              {count} review{count > 1 ? "s" : ""}
            </p>
          </div>
          <ul className="flex-1 space-y-1" aria-label="Rating breakdown">
            {distribution.map(({ stars, count: c }) => (
              <li key={stars} className="flex items-center gap-2 text-xs text-slate-500">
                <span className="w-3">{stars}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-white">
                  <span
                    className="block h-full rounded-full bg-brand"
                    style={{ width: `${(c / count) * 100}%` }}
                  />
                </span>
                <span className="w-4 text-right">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-lavender p-4 text-sm text-slate-500">No verified reviews yet.</p>
      )}

      {canReview && (
        <button type="button" onClick={() => setEditing(true)} className="min-h-[44px] px-2 text-sm font-semibold text-brand">
          Edit
        </button>
      )}
      {!canReview && !myReview && <Gate eligibility={eligibility} />}

      {count > 0 && (
        <ul className="mt-3 space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-slate-900">{r.authorName}</span>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(r.createdAt)}</span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <Stars value={r.rating} size={14} />
                <span className="inline-flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
                  <BadgeCheck size={12} aria-hidden="true" />
                  Verified contact
                </span>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.text}</p>
              {canReport && myReview?.id !== r.id && <ReportReview reviewId={r.id} />}
              {myReview?.id === r.id && !editing && (
                <div className="mt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="min-h-[44px] px-2 text-sm font-semibold text-brand"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(r.id)}
                    className="min-h-[44px] px-2 text-sm font-semibold text-rose-500"
                  >
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}