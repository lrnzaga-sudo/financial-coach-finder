import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  MoreHorizontal,
  Heart,
  MapPin,
  Clock,
  Languages,
  Monitor,
  Building2,
  BadgeCheck,
  DollarSign,
  Star,
  Send,
  MessageSquareText,
  CheckCircle2,
  X,
  CalendarClock,
} from "lucide-react";
import { useCoachProfile } from "../hooks/useCoachProfile.js";
import { useFavorites } from "../hooks/useFavorites.js";
import { useAuth } from "../hooks/useAuth.js";
import { useInquiries } from "../hooks/useInquiries.js";
import { createInquiry } from "../services/inquiriesService.js";
import { apiEnabled, sendInquiry } from "../services/coachService.js";
import { signupPath } from "../lib/nav.js";
import { formatDate } from "../lib/format.js";
import ReviewsSection from "../components/ReviewsSection.jsx";
import { useCoachReviews } from "../hooks/useCoachReviews.js";
import { VerifiedCredentials } from "../components/CredentialBadge.jsx";
import BookingSheet from "../components/booking/BookingSheet.jsx";
import UpcomingBookingNotice from "../components/booking/UpcomingBookingNotice.jsx";
import { useCoachRules } from "../hooks/useScheduling.js";
import ChatButton from "../components/messaging/ChatButton.jsx";
import FeaturedBadge from "../components/growth/FeaturedBadge.jsx";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { useProfileView } from "../hooks/useTracking.js";

const MESSAGE_MAX = 500;
const MESSAGE_MIN = 20;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Stat tile shown in the row under the name. */
function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl bg-lavender px-2 py-3 text-center">
      <Icon size={20} aria-hidden="true" className="text-brand" />
      <span className="text-[11px] font-medium text-slate-500">{label}</span>
      <span className="text-xs font-semibold text-slate-900">{value}</span>
    </div>
  );
}

/** Circular progress ring for the client rating (out of 5). */
function RatingRing({ rating }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - rating / 5);

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 48 48" className="h-14 w-14 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={radius} fill="none" stroke="#E2E8F0" strokeWidth="4" />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="#5B3FE0"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-xs font-semibold text-slate-900">{rating.toFixed(1)}</span>
    </div>
  );
}

/**
 * Inquiry form. The visitor writes to the coach through this form, and the
 * coach's email address is never rendered or sent to the browser.
 * In the MVP, submit posts to an API endpoint that emails the coach.
 */
function InquiryForm({ coach, onSuccess }) {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name ?? "", email: user?.email ?? "", message: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (form.message.trim().length < MESSAGE_MIN) {
      next.message = `Write at least ${MESSAGE_MIN} characters so the coach knows how to help.`;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      // API coaches have numeric ids. Locally approved applications (app-...) have no backend yet.
      let serverId = null;
      let delivered = true;
      if (apiEnabled && /^\d+$/.test(String(coach.id))) {
        const sent = await sendInquiry(coach.id, { name: form.name.trim(), email: form.email.trim(), message: form.message.trim() });
        serverId = sent.id;
        delivered = sent.status !== "failed";
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
      // Record it so the client can track it under My inquiries. A real backend
      // returns this record after emailing the coach.
      const inquiry = createInquiry({ coach, name: form.name, email: form.email, message: form.message, serverId });
      onSuccess(form.name.trim(), inquiry, delivered);
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) setErrors(err.fields);
      setSubmitError(
        err.status === 429
          ? "You've sent several messages recently. Please try again in a few minutes."
          : Object.values(err.fields ?? {})[0] ??
            (err.status === 0 ? err.message : `We couldn't send your message (error ${err.status ?? "unknown"}).`)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const remaining = MESSAGE_MAX - form.message.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Name */}
      <div>
        <label htmlFor="inquiry-name" className="mb-1.5 block text-sm font-medium text-slate-900">
          Your name
        </label>
        <input
          id="inquiry-name"
          type="text"
          autoComplete="name"
          value={form.name}
          onChange={update("name")}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "inquiry-name-error" : undefined}
          placeholder="Jordan Reyes"
          className={`h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
            errors.name ? "border-rose-400" : "border-slate-200 focus:border-brand"
          }`}
        />
        {errors.name && (
          <p id="inquiry-name-error" className="mt-1 text-xs text-rose-500">
            {errors.name}
          </p>
        )}
      </div>

      {/* Email */}
      <div>
        <label htmlFor="inquiry-email" className="mb-1.5 block text-sm font-medium text-slate-900">
          Your email
        </label>
        <input
          id="inquiry-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={form.email}
          onChange={update("email")}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "inquiry-email-error" : "inquiry-email-help"}
          placeholder="you@example.com"
          className={`h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
            errors.email ? "border-rose-400" : "border-slate-200 focus:border-brand"
          }`}
        />
        {errors.email ? (
          <p id="inquiry-email-error" className="mt-1 text-xs text-rose-500">
            {errors.email}
          </p>
        ) : (
          <p id="inquiry-email-help" className="mt-1 text-xs text-slate-500">
            {coach.name} will reply to this address.
          </p>
        )}
      </div>

      {/* Message */}
      <div>
        <label htmlFor="inquiry-message" className="mb-1.5 block text-sm font-medium text-slate-900">
          Your message
        </label>
        <textarea
          id="inquiry-message"
          rows={5}
          maxLength={MESSAGE_MAX}
          value={form.message}
          onChange={update("message")}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "inquiry-message-error" : "inquiry-message-help"}
          placeholder="For example: I have $5,000 in credit card debt and want help making a plan."
          className={`w-full resize-none rounded-xl border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
            errors.message ? "border-rose-400" : "border-slate-200 focus:border-brand"
          }`}
        />
        <div className="mt-1 flex items-start justify-between gap-3">
          {errors.message ? (
            <p id="inquiry-message-error" className="text-xs text-rose-500">
              {errors.message}
            </p>
          ) : (
            <p id="inquiry-message-help" className="text-xs text-slate-500">
              Tell the coach your goal and what you have already tried.
            </p>
          )}
          <span
            className={`shrink-0 text-xs tabular-nums ${remaining < 50 ? "text-amber-600" : "text-slate-400"}`}
            aria-live="polite"
          >
            {remaining} left
          </span>
        </div>
      </div>

      {submitError && (
        <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {submitError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-60"
      >
        <Send size={18} aria-hidden="true" />
        {submitting ? "Sending..." : "Send message"}
      </button>

      <p className="text-center text-xs text-slate-500">
        Your message goes to {coach.name} by email. Your email address stays private until you reply.
      </p>
    </form>
  );
}

/** Confirmation shown after a successful send. */
function InquirySuccess({ coach, name, inquiryId, delivered }) {
  const { isAuthenticated } = useAuth();

  return (
    <div role="status" className="flex flex-col items-center rounded-2xl bg-lavender px-6 py-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircle2 size={28} aria-hidden="true" />
      </span>
      <h3 className="mt-4 font-semibold text-slate-900">
        {delivered ? `Message sent, ${name}` : `Message saved, ${name}`}
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        {delivered
          ? `${coach.replyTime ? `${coach.name} usually replies within ${coach.replyTime}.` : `${coach.name} will reply by email.`} Check your inbox for their response.`
          : `We couldn't email ${coach.name} just now. Your message is saved, so you don't need to send it again.`}
      </p>
      <Link
        to={isAuthenticated ? `/inquiries/${inquiryId}` : signupPath("/inquiries")}
        className="mt-4 inline-flex min-h-[44px] items-center font-semibold text-brand active:scale-95"
      >
        {isAuthenticated ? "View this inquiry" : "Create an account to track replies"}
      </Link>
    </div>
  );
}

export default function CoachProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { coach, loading } = useCoachProfile(id);

  const { isSaved, toggle } = useFavorites();
  const { isAuthenticated } = useAuth();
  const { items: inquiries } = useInquiries();
  const [formOpen, setFormOpen] = useState(false);
  const [sent, setSent] = useState(null); // { name, inquiryId } after a successful send

  const saved = coach ? isSaved(coach.id) : false;
  const previous = coach && isAuthenticated ? inquiries.find((i) => i.coachId === coach.id) : undefined;

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/coaches");
  };

  const openForm = () => {
    setFormOpen(true);
    // Let the form render before scrolling to it.
    requestAnimationFrame(() => {
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const { count: reviewCount } = useCoachReviews(coach?.id);
  const [bookOpen, setBookOpen] = useState(false);
  const { rules: bookingRules } = useCoachRules(coach?.id);
  const canBook = Boolean(bookingRules?.enabled);

  useProfileView(coach?.id);
  const promoted = useFeaturedIds().has(String(coach?.id));

  if (!coach && loading) {
    return <p role="status" className="p-6 text-center text-slate-500">Loading profile...</p>;
  }

  if (!coach) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-semibold">Coach not found</h1>
        <Link to="/coaches" className="mt-4 min-h-[44px] font-semibold text-brand active:scale-95">
          Back to coaches
        </Link>
      </main>
    );
  }

  const [credentialCode, ...credentialRest] = coach.credentials.split(", ");
  const credentialName = credentialRest.join(", ");

  const sessionValue =
    coach.sessionTypes.includes("remote") && coach.sessionTypes.includes("in-person")
      ? "Remote & in-person"
      : coach.sessionTypes.includes("remote")
      ? "Remote only"
      : "In-person only";

  return (
    <div className="min-h-dvh bg-lavender pb-36">
      {/* Banner with floating buttons */}
      <div className="relative h-56 bg-gradient-to-br from-brand via-brand to-brand-deep">
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)]">
          <button
            type="button"
            onClick={goBack}
            aria-label="Go back"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md active:scale-95"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => toggle(coach.id)}
              aria-pressed={saved}
              aria-label={saved ? "Unsave coach" : "Save coach"}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md active:scale-95"
            >
              <Bookmark
                size={20}
                aria-hidden="true"
                className={saved ? "fill-brand text-brand" : "text-slate-700"}
              />
            </button>
            <button
              type="button"
              aria-label="More options"
              onClick={() => navigate(`/coaches/${coach.id}/options`)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md active:scale-95"
            >
              <MoreHorizontal size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Overlapping content sheet */}
      <main className="relative -mt-10 rounded-t-3xl bg-white px-5 pb-6 pt-5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        {/* Header */}
        <div className="flex items-start gap-4">
          <img
            src={coach.photo}
            alt={`Portrait of ${coach.name}`}
            className="-mt-12 h-20 w-20 shrink-0 rounded-2xl bg-slate-200 object-cover ring-4 ring-white shadow-md"
          />
          <div className="min-w-0 flex-1 pt-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-xl font-semibold text-slate-900">{coach.name}</h1>
              <BadgeCheck size={18} aria-label="Verified coach" className="shrink-0 text-brand" />
            </div>
            {promoted && <FeaturedBadge className="mt-1" />}
            <p className="mt-0.5 text-lg font-semibold leading-snug text-slate-900">{coach.credentials}</p>
          </div>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
          <li className="flex items-center gap-3">
            <MapPin size={18} aria-hidden="true" className="text-brand" />
            {coach.sessionTypes.includes("in-person") ? coach.city : "Works remotely"}
          </li>
          {coach.replyTime && (
            <li className="flex items-center gap-3">
              <Clock size={18} aria-hidden="true" className="text-brand" />
              Typically replies in {coach.replyTime}
            </li>
          )}
          <li className="flex items-center gap-3">
            <DollarSign size={18} aria-hidden="true" className="text-brand" />
            ${coach.hourlyRate} per hour
          </li>
        </ul>

        <div className="mt-5 grid grid-cols-4 gap-2">
          <InfoTile icon={Monitor} label="Sessions" value={sessionValue} />
          <InfoTile icon={Languages} label="Languages" value={`${coach.languages.length}`} />
          <InfoTile icon={Star} label="Reviews" value={`${reviewCount}`} />
          <InfoTile icon={Building2} label="Specialties" value={`${coach.specialties.length}`} />
        </div>

        <section aria-labelledby="about-title" className="mt-6">
          <h2 id="about-title" className="font-semibold text-slate-900">About</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{coach.bio}</p>
        </section>

        <section aria-labelledby="credentials-title" className="mt-6">
          <h2 id="credentials-title" className="font-semibold text-slate-900">Credentials</h2>
          <div className="mt-2 flex items-center gap-3 rounded-2xl bg-lavender p-4">
            <span className="flex h-12 min-w-12 shrink-0 items-center justify-center rounded-xl bg-brand px-2 text-sm font-bold text-white">
              {credentialCode}
            </span>
            <p className="text-sm text-slate-700">{credentialName || coach.credentials}</p>
          </div>

          {coach.verifiedCredentials ? (
            <ul className="mt-3 space-y-2">
              {coach.verifiedCredentials.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-sm text-slate-700">
                  <BadgeCheck size={16} className="text-brand" aria-hidden="true" />
                  {c.label} verified
                </li>
              ))}
              {!coach.verifiedCredentials.length && (
                <li className="text-sm text-slate-500">No verified credentials yet.</li>
              )}
            </ul>
          ) : (
            <VerifiedCredentials coachId={coach.id} showEmptyNote className="mt-3" />
          )}
        </section>

        <section aria-labelledby="specialties-title" className="mt-6">
          <h2 id="specialties-title" className="font-semibold text-slate-900">Specialties</h2>
          <ul className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5 py-1">
            {coach.specialties.map((s) => (
              <li key={s} className="shrink-0 rounded-full bg-brand/10 px-4 py-2 text-sm font-medium text-brand">
                {s}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="languages-title" className="mt-6">
          <h2 id="languages-title" className="font-semibold text-slate-900">Languages</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {coach.languages.map((l) => (
              <li key={l} className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-700">
                {l}
              </li>
            ))}
          </ul>
        </section>

        <ReviewsSection coachId={coach.id} />

        <section aria-labelledby="rates-title" className="mt-6">
          <h2 id="rates-title" className="font-semibold text-slate-900">Rates</h2>
          <div className="mt-2 flex items-center justify-between rounded-2xl border border-slate-200 p-4">
            <div>
              <p className="text-lg font-semibold text-slate-900">${coach.hourlyRate}/hr</p>
              <p className="text-sm text-slate-500">Per session, confirmed with the coach</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <DollarSign size={18} aria-hidden="true" />
            </span>
          </div>
        </section>

        {/* Booking */}
        <section id="booking" aria-labelledby="booking-title" className="mt-6 scroll-mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <CalendarClock size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="booking-title" className="font-semibold text-slate-900">
                  Book a session
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {canBook
                    ? `${bookingRules.durationMin}-minute sessions. Times are shown in your time zone.`
                    : "Online booking isn't open yet. Send a message to arrange a time."}
                </p>
              </div>
            </div>

            <UpcomingBookingNotice coachId={coach.id} />

            {canBook && (
              <button
                type="button"
                onClick={() => setBookOpen(true)}
                className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-brand font-semibold text-brand transition active:scale-95"
              >
                <CalendarClock size={18} aria-hidden="true" />
                See available times
              </button>
            )}
          </div>
        </section>
        
        {/* Inquiry form */}
        <section id="contact" aria-labelledby="contact-title" className="mt-6 scroll-mt-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <MessageSquareText size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 id="contact-title" className="font-semibold text-slate-900">
                  Ask {coach.name.split(" ")[0]} a question
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Send a message without sharing the coach's email address.
                </p>
              </div>
            </div>

            <ChatButton coach={coach} className="mt-4" />

            {previous && !sent && (
              <Link
                to={`/inquiries/${previous.id}`}
                className="mt-4 flex min-h-[44px] items-center justify-between gap-3 rounded-2xl bg-lavender px-4 py-3 text-sm text-slate-700"
              >
                <span>You messaged {coach.name.split(" ")[0]} on {formatDate(previous.createdAt)}.</span>
                <span className="shrink-0 font-semibold text-brand">View</span>
              </Link>
            )}

            <div className="mt-5">
              {sent ? (
                <InquirySuccess coach={coach} name={sent.name} inquiryId={sent.inquiryId} delivered={sent.delivered} />
              ) : formOpen ? (
                <InquiryForm coach={coach} onSuccess={(name, inquiry, delivered) => setSent({ name, inquiryId: inquiry.id, delivered })} />
              ) : (
                <button
                  type="button"
                  onClick={openForm}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-brand font-semibold text-brand transition active:scale-95"
                >
                  <Send size={18} aria-hidden="true" />
                  Write a message
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Sticky action bar */}
      <div className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-[430px] -translate-x-1/2 items-center gap-3 bg-white px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => toggle(coach.id)}
          aria-pressed={saved}
          aria-label={saved ? "Unsave coach" : "Save coach"}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-slate-200 active:scale-95"
        >
          <Heart
            size={20}
            aria-hidden="true"
            className={saved ? "fill-rose-400 text-rose-400" : "text-slate-600"}
          />
        </button>
                {canBook && (
          <button
            type="button"
            onClick={openForm}
            disabled={Boolean(sent)}
            className="flex h-12 items-center justify-center gap-2 rounded-full border border-brand px-5 font-semibold text-brand active:scale-95 disabled:opacity-60"
          >
            <Send size={18} aria-hidden="true" />
            {sent ? "Sent" : "Message"}
          </button>
        )}
        <button
          type="button"
          onClick={canBook ? () => setBookOpen(true) : openForm}
          disabled={!canBook && Boolean(sent)}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95 disabled:opacity-60"
        >
          {canBook ? <CalendarClock size={18} aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
          {canBook ? "Book a session" : sent ? "Message sent" : "Contact coach"}
        </button>

        <BookingSheet open={bookOpen} onClose={() => setBookOpen(false)} coach={coach} />
      </div>
    </div>
  );
}