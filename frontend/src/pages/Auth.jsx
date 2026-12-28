import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { safeNext } from "../lib/nav.js";
import { validateName, validateEmail, validatePassword, PASSWORD_MIN } from "../lib/validation.js";
import TextField from "../components/TextField.jsx";
import { apiEnabled } from "../services/apiClient.js";
import GoogleButton, { googleClientId } from "../components/GoogleButton.jsx";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M16.37 1.43c0 1.14-.46 2.22-1.2 3-.8.84-2.1 1.5-3.15 1.4-.13-1.1.4-2.26 1.1-3 .8-.86 2.2-1.5 3.25-1.4zM20.5 17.2c-.55 1.27-.82 1.84-1.52 2.96-.98 1.57-2.37 3.52-4.08 3.54-1.52.02-1.92-.99-3.99-.98-2.07.01-2.5 1-4.02.99-1.71-.02-3.02-1.78-4-3.35C-.1 15.9-.4 10.7 1.6 8.1c1.4-1.82 3.6-2.88 5.67-2.88 2.1 0 3.42 1.15 5.15 1.15 1.68 0 2.7-1.15 5.13-1.15 1.84 0 3.78 1 5.17 2.73-4.54 2.49-3.8 8.97.78 9.25z" />
    </svg>
  );
}

/** One page for /login and /signup. */
export default function Auth({ mode }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, signUp, logIn, googleSignIn } = useAuth();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [notice, setNotice] = useState(
    params.get("verified") === "1" ? "Email verified. You can log in now."
      : params.get("verified") === "0" ? "That link is invalid or expired. Log in to request a new one." : ""
  );
  const [unverified, setUnverified] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [linkCredential, setLinkCredential] = useState("");
  const [linkPassword, setLinkPassword] = useState("");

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
      setNotice("");
      setUnverified(false);
      if (isSignup) {
        const result = await signUp(form);
        if (result?.verify) navigate(`/verify-email?token=${result.token}&email=${encodeURIComponent(form.email.trim())}&next=${encodeURIComponent(next)}`);
      } else await logIn(form);
    } catch (err) {
      if (err.unverified) return navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}`);
      if (err.field) setErrors((prev) => ({ ...prev, [err.field]: err.message }));
      else setFormError(err.message || "Something went wrong. Please try again.");
      setUnverified(Boolean(err.unverified));
      setSubmitting(false);
    }
  };

  const handleGoogle = async (credential, password) => {
    setFormError("");
    setNotice("");
    try {
      await googleSignIn(credential, password);
    } catch (err) {
      if (err.linkRequired) setLinkCredential(credential);
      else if (err.field === "credential") setLinkCredential("");
      setFormError(err.message || "Google sign-in failed. Please try again.");
    }
  };

  // UI only for now: no backend behind Apple yet.
  const comingSoon = (what) => () => setFormError(`${what} isn't available yet.`);

  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate("/"));
  const otherPath = `${isSignup ? "/login" : "/signup"}?next=${encodeURIComponent(next)}`;

  return (
    <div className="flex min-h-dvh flex-col bg-white px-5 pb-8 pt-3">
      <button
        type="button"
        onClick={goBack}
        aria-label="Go back"
        className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-900 transition active:scale-95"
      >
        <ChevronLeft size={24} aria-hidden="true" />
      </button>

      <main className="flex flex-1 flex-col">
        <header className="mt-2 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            {isSignup ? "Create account" : "Welcome back"}
          </h1>
          <p className="mx-auto mt-2 max-w-[280px] text-sm text-slate-500">
            {isSignup
              ? "Save coaches and track your messages in one place."
              : "Access your saved coaches and messages by logging in."}
          </p>
        </header>

        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
          {isSignup && (
            <TextField
              variant="filled"
              id="auth-name"
              label="Name"
              autoComplete="name"
              value={form.name}
              onChange={update("name")}
              error={errors.name}
              placeholder="Jordan Reyes"
            />
          )}
          <TextField
            variant="filled"
            id="auth-email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            error={errors.email}
            placeholder="Enter your email"
          />
          <TextField
            variant="filled"
            id="auth-password"
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete={isSignup ? "new-password" : "current-password"}
            value={form.password}
            onChange={update("password")}
            error={errors.password}
            placeholder="Enter your password"
            help={isSignup ? `At least ${PASSWORD_MIN} characters.` : undefined}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="flex h-11 w-11 items-center justify-center rounded-full text-slate-500 transition active:scale-95"
              >
                {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
              </button>
            }
          />
          {isSignup && (
            <TextField variant="filled" id="auth-confirm" label="Confirm password" type={showPassword ? "text" : "password"}
              autoComplete="new-password" value={form.confirm} onChange={update("confirm")} error={errors.confirm} />
          )}

          {!isSignup && (
            <div className="flex items-center justify-between">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-900">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-5 w-5 rounded accent-brand"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="flex min-h-[44px] items-center text-sm font-semibold text-brand"
              >
                Forgot password?
              </button>
            </div>
          )}

          {formError && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {formError}
            </p>
          )}

          {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95 disabled:opacity-60"
          >
            {submitting
              ? isSignup ? "Creating account..." : "Signing in..."
              : isSignup ? "Create account" : "Sign in"}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3" role="separator" aria-label="or">
          <span className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium text-slate-500">OR</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="space-y-3">
          {apiEnabled && googleClientId ? (
            <GoogleButton onCredential={handleGoogle} />
          ) : (
            <button
              type="button"
              onClick={comingSoon("Google sign-in")}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-lavender text-sm font-medium text-slate-900 transition active:scale-95"
            >
              <GoogleIcon />
              Continue with Google
            </button>
          )}
          {linkCredential && (
            <div className="space-y-3">
              <TextField variant="filled" id="link-password" label="Password for your existing account" type="password"
                autoComplete="current-password" value={linkPassword} onChange={(e) => setLinkPassword(e.target.value)} />
              <button
                type="button"
                disabled={!linkPassword}
                onClick={() => handleGoogle(linkCredential, linkPassword)}
                className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white disabled:opacity-60"
              >
                Connect Google
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={comingSoon("Apple sign-in")}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-lavender text-sm font-medium text-slate-900 transition active:scale-95"
          >
            <AppleIcon />
            Continue with Apple
          </button>
        </div>

        <p className="mt-auto pt-8 text-center text-sm text-slate-600">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <Link to={otherPath} className="inline-flex min-h-[44px] items-center font-semibold text-slate-900">
            {isSignup ? "Log in" : "Sign up"}
          </Link>
        </p>

        {import.meta.env.DEV && (
          <p className="text-center text-xs text-slate-400">
            Dev mode: accounts are stored in this browser only.
          </p>
        )}
      </main>
    </div>
  );
}