import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, CheckCircle2, ShieldCheck } from "lucide-react";
import { Chip } from "../components/ChipRow.jsx";
import { SPECIALTIES, LANGUAGES } from "../lib/filters.js";
import { addApplication } from "../data/applications.js";
import { applicationApiEnabled, submitApplication } from "../services/applicationService.js";
import { CREDENTIAL_TYPES } from "../services/credentialsService.js";

const CREDENTIALS = CREDENTIAL_TYPES.map((t) => (t.code === "OTHER" ? "Other" : t.code));
const SESSION_TYPES = [
  { value: "remote", label: "Remote" },
  { value: "in-person", label: "In-person" },
];
const BIO_MIN = 80;
const BIO_MAX = 500;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INITIAL = {
  name: "",
  email: "",
  phone: "",
  credential: "",
  credentialNumber: "",
  credentialBody: "",
  city: "",
  sessionTypes: [],
  specialties: [],
  languages: [],
  hourlyRate: "",
  bio: "",
  photo: null,
  agree: false,
};

function validate(f) {
  const e = {};
  if (!f.name.trim()) e.name = "Enter your full name.";
  if (!EMAIL_PATTERN.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (f.phone && !/^[+\d\s()-]{7,}$/.test(f.phone.trim())) {
    e.phone = "Enter a valid phone number, or leave this blank.";
  }
  if (!f.credential) e.credential = "Choose your credential.";
  if (!f.credentialNumber.trim()) e.credentialNumber = "Enter your certificate or license number.";
  if (!f.credentialBody.trim()) e.credentialBody = "Enter the organization that issued it.";
  if (!f.city.trim()) e.city = "Enter your city.";
  if (!f.sessionTypes.length) e.sessionTypes = "Choose at least one session type.";
  if (!f.specialties.length) e.specialties = "Choose at least one specialty.";
  if (!f.languages.length) e.languages = "Choose at least one language.";
  const rate = Number(f.hourlyRate);
  if (!f.hourlyRate || Number.isNaN(rate) || rate < 20 || rate > 500) {
    e.hourlyRate = "Enter an hourly rate between $20 and $500.";
  }
  if (f.bio.trim().length < BIO_MIN) {
    e.bio = `Write at least ${BIO_MIN} characters about your experience.`;
  }
  if (!f.agree) e.agree = "Please confirm the agreement to continue.";
  return e;
}

const inputClass = (error) =>
  `h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
    error ? "border-rose-400" : "border-slate-200 focus:border-brand"
  }`;

/** Wraps a single labelled input with its error or help text. */
function Field({ name, label, error, help, children }) {
  return (
    <div id={`field-${name}`} className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium text-slate-900">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-rose-500">{error}</p>
      ) : help ? (
        <p className="text-xs text-slate-500">{help}</p>
      ) : null}
    </div>
  );
}

/** Multi-select group of chips. */
function ChipGroup({ name, label, options, selected, onToggle, error, help }) {
  return (
    <fieldset id={`field-${name}`} className="space-y-2">
      <legend className="mb-1.5 text-sm font-medium text-slate-900">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const value = typeof opt === "string" ? opt : opt.value;
          const text = typeof opt === "string" ? opt : opt.label;
          return (
            <Chip key={value} active={selected.includes(value)} onClick={() => onToggle(value)}>
              {text}
            </Chip>
          );
        })}
      </div>
      {error ? (
        <p className="text-xs text-rose-500">{error}</p>
      ) : help ? (
        <p className="text-xs text-slate-500">{help}</p>
      ) : null}
    </fieldset>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-5 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

export default function JoinAsCoach() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const toggle = (key, value) => {
    const list = form[key];
    set(key, list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_PHOTO_BYTES) {
      setErrors((err) => ({ ...err, photo: "Upload a JPG or PNG under 5 MB." }));
      return;
    }
    set("photo", file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);

    const firstError = Object.keys(found)[0];
    if (firstError) {
      document.getElementById(`field-${firstError}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    const finish = () => {
      setSubmitting(false);
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    if (applicationApiEnabled) {
      submitApplication(form)
        .then(finish)
        .catch((err) => {
          setSubmitting(false);
          if (err.fields && Object.keys(err.fields).length) setErrors(err.fields);
          setSubmitError(
            err.status === 429
              ? "Too many applications from this connection. Please try again later."
              : err.fields?.email
                ? err.fields.email
                : "We couldn't submit your application. Please check the form and try again."
          );
        });
      return;
    }

    // No API configured: keep the browser-only mock.
    setTimeout(() => {
      const { photo, ...rest } = form;
      addApplication({
        ...rest,
        hourlyRate: Number(form.hourlyRate),
        photoName: photo?.name ?? null,
        submittedAt: new Date().toISOString(),
      });
      finish();
    }, 800);
  };

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  if (done) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-lavender px-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 size={32} aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold text-slate-900">Application received</h1>
        <p className="mt-2 text-sm text-slate-600">
          We review every profile by hand. You'll get an email within 3 business days.
        </p>
        <Link
          to="/"
          className="mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-full bg-brand font-semibold text-white active:scale-95"
        >
          Back to home
        </Link>
      </div>
    );
  }

  const bioRemaining = BIO_MAX - form.bio.length;

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-lavender/95 px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3 backdrop-blur">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <h1 className="text-lg font-semibold">Join as a coach</h1>
      </header>

      <main className="space-y-5 px-5">
        <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
            <ShieldCheck size={20} aria-hidden="true" />
          </span>
          <p className="text-sm text-slate-600">
            Listing is free, with optional paid plans for analytics and featured placement. Every application is
            reviewed by hand before your profile appears in the directory. Your email stays private and is never shown
            to clients.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Section title="About you">
            <Field name="name" label="Full name" error={errors.name}>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                aria-invalid={Boolean(errors.name)}
                className={inputClass(errors.name)}
              />
            </Field>

            <Field name="email" label="Email" error={errors.email} help="Used for your review result and client messages.">
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={Boolean(errors.email)}
                className={inputClass(errors.email)}
              />
            </Field>

            <Field name="phone" label="Phone (optional)" error={errors.phone}>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                className={inputClass(errors.phone)}
              />
            </Field>

            <Field name="city" label="City" error={errors.city}>
              <input
                id="city"
                type="text"
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                aria-invalid={Boolean(errors.city)}
                className={inputClass(errors.city)}
              />
            </Field>
          </Section>

          <Section title="Credentials">
            <Field name="credential" label="Credential" error={errors.credential}>
              <select
                id="credential"
                value={form.credential}
                onChange={(e) => set("credential", e.target.value)}
                aria-invalid={Boolean(errors.credential)}
                className={`${inputClass(errors.credential)} appearance-none`}
              >
                <option value="">Choose one</option>
                {CREDENTIALS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              name="credentialNumber"
              label="Certificate or license number"
              error={errors.credentialNumber}
              help="An admin checks this with the issuer. It is never shown publicly."
            >
              <input
                id="credentialNumber"
                type="text"
                value={form.credentialNumber}
                onChange={(e) => set("credentialNumber", e.target.value)}
                aria-invalid={Boolean(errors.credentialNumber)}
                className={inputClass(errors.credentialNumber)}
              />
            </Field>

            <Field name="credentialBody" label="Issuing organization" error={errors.credentialBody} help="For example, CFP Board or NFCC.">
              <input
                id="credentialBody"
                type="text"
                value={form.credentialBody}
                onChange={(e) => set("credentialBody", e.target.value)}
                aria-invalid={Boolean(errors.credentialBody)}
                className={inputClass(errors.credentialBody)}
              />
            </Field>
          </Section>

          <Section title="Your practice">
            <ChipGroup
              name="sessionTypes"
              label="Session types"
              options={SESSION_TYPES}
              selected={form.sessionTypes}
              onToggle={(v) => toggle("sessionTypes", v)}
              error={errors.sessionTypes}
            />

            <ChipGroup
              name="specialties"
              label="Specialties"
              options={SPECIALTIES}
              selected={form.specialties}
              onToggle={(v) => toggle("specialties", v)}
              error={errors.specialties}
              help="Choose the areas you work in most."
            />

            <ChipGroup
              name="languages"
              label="Languages"
              options={LANGUAGES}
              selected={form.languages}
              onToggle={(v) => toggle("languages", v)}
              error={errors.languages}
            />

            <Field name="hourlyRate" label="Hourly rate (USD)" error={errors.hourlyRate} help="Between $20 and $500.">
              <input
                id="hourlyRate"
                type="number"
                inputMode="decimal"
                min={20}
                max={500}
                value={form.hourlyRate}
                onChange={(e) => set("hourlyRate", e.target.value)}
                aria-invalid={Boolean(errors.hourlyRate)}
                className={inputClass(errors.hourlyRate)}
              />
            </Field>
          </Section>

          <Section title="Your profile">
            <Field name="bio" label="About you" error={errors.bio}>
              <textarea
                id="bio"
                rows={6}
                maxLength={BIO_MAX}
                value={form.bio}
                onChange={(e) => set("bio", e.target.value)}
                aria-invalid={Boolean(errors.bio)}
                placeholder="Your experience, who you help, and how a session works."
                className={`w-full resize-none rounded-xl border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
                  errors.bio ? "border-rose-400" : "border-slate-200 focus:border-brand"
                }`}
              />
              <p className={`text-right text-xs tabular-nums ${bioRemaining < 50 ? "text-amber-600" : "text-slate-400"}`}>
                {bioRemaining} left
              </p>
            </Field>

            <div id="field-photo" className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-900">Profile photo (optional)</span>
              <label
                htmlFor="photo"
                className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-700 active:scale-95"
              >
                <Camera size={18} aria-hidden="true" className="text-brand" />
                {form.photo ? form.photo.name : "Choose a JPG or PNG under 5 MB"}
              </label>
              <input id="photo" type="file" accept="image/*" onChange={handlePhoto} className="sr-only" />
              {errors.photo && <p className="text-xs text-rose-500">{errors.photo}</p>}
            </div>
          </Section>

          <div id="field-agree" className="rounded-2xl bg-white p-5 shadow-sm">
            <label className="flex min-h-[44px] items-start gap-3 text-sm text-slate-700">
              <input
                id="agree"
                type="checkbox"
                checked={form.agree}
                onChange={(e) => set("agree", e.target.checked)}
                aria-invalid={Boolean(errors.agree)}
                className="mt-1 h-5 w-5 shrink-0 accent-brand"
              />
              <span>
                I confirm this information is accurate and agree to the coach guidelines. CoachFinder
                does not provide investment advice.
              </span>
            </label>
            {errors.agree && <p className="mt-2 text-xs text-rose-500">{errors.agree}</p>}
          </div>

          {submitError && (
            <p role="alert" className="mb-3 text-sm text-rose-600">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit application"}
          </button>
        </form>
      </main>
    </div>
  );
}