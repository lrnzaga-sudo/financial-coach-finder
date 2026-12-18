import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";
import { safeNext } from "../lib/nav.js";
import { validateName, validateEmail, validatePassword, PASSWORD_MIN } from "../lib/validation.js";
import PageHeader from "../components/PageHeader.jsx";
import TextField from "../components/TextField.jsx";

/** One page for /login and /signup. */
export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, signUp, logIn } = useAuth();

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Once the session starts (or if already signed in), continue to the destination.
  if (user) return <Navigate to={next} replace />;

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((err) => ({ ...err, [field]: undefined }));
  };

  const validate = () => {
    const found = {};
    if (isSignup) {
      const nameError = validateName(form.name);
      if (nameError) found.name = nameError;
    }
    const emailError = validateEmail(form.email);
    if (emailError) found.email = emailError;
    if (isSignup) {
      const passwordError = validatePassword(form.password);
      if (passwordError) found.password = passwordError;
    } else if (!form.password) {
      found.password = "Enter your password.";
    }
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (isSignup) await signUp(form);
      else await logIn(form);
      // The <Navigate> above runs on the next render, once the user exists.
    } catch (err) {
      if (err.field) setErrors((prev) => ({ ...prev, [err.field]: err.message }));
      else setFormError(err.message || "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  };

  const otherPath = `${isSignup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`;

  return (
    <div className="min-h-dvh pb-10">
      <PageHeader title={isSignup ? "Create account" : "Log in"} fallback="/" />

      <main className="px-5 pt-2">
        <p className="text-sm text-slate-500">
          {isSignup
            ? "Save coaches and track your messages in one place."
            : "Welcome back. Log in to see your saved coaches and messages."}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 rounded-3xl bg-white p-5 shadow-sm">
          {isSignup && (
            <TextField
              id="auth-name"
              label="Your name"
              autoComplete="name"
              value={form.name}
              onChange={update("name")}
              error={errors.name}
              placeholder="Jordan Reyes"
            />
          )}
          <TextField
            id="auth-email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            error={errors.email}
            placeholder="you@example.com"
          />
          <TextField
            id="auth-password"
            label="Password"
            type="password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={form.password}
            onChange={update("password")}
            error={errors.password}
            help={isSignup ? `At least ${PASSWORD_MIN} characters.` : undefined}
          />

          {formError && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-60"
          >
            {submitting ? (isSignup ? "Creating account..." : "Logging in...") : isSignup ? "Create account" : "Log in"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          {isSignup ? "Already have an account?" : "New here?"}{" "}
          <Link to={otherPath} className="inline-flex min-h-[44px] items-center font-semibold text-brand">
            {isSignup ? "Log in" : "Create an account"}
          </Link>
        </p>

        {import.meta.env.DEV && (
          <p className="mt-2 text-center text-xs text-slate-400">
            Dev mode: accounts are stored in this browser only.
          </p>
        )}
      </main>
    </div>
  );
}
