// src/pages/Login.jsx
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Check } from "lucide-react";

/* Palette: replace these classes with your own Tailwind tokens (tailwind.config.js) */
const theme = {
  page: "bg-white",
  title: "text-gray-900",
  text: "text-gray-600",
  label: "text-gray-900",
  field: "bg-gray-100 text-gray-900 placeholder:text-gray-500 focus:ring-primary-500",
  primaryBtn: "bg-primary-600 text-white hover:bg-primary-700",
  secondaryBtn: "bg-gray-100 text-gray-900 hover:bg-gray-200",
  checkOn: "bg-primary-600 border-primary-600",
  link: "text-primary-600",
  divider: "bg-gray-200",
};

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/>
    <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.3.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/>
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/>
  </svg>
);

const AppleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.4 12.7c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9s-1.9-.8-3.2-.8c-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.400 1.2 9.800.8 1.200 1.800 2.500 3 2.500 1.200 0 1.700-.8 3.100-.8s1.900.8 3.200.8c1.300 0 2.200-1.200 3-2.400.9-1.400 1.300-2.700 1.300-2.800-.1 0-2.500-1-2.500-4.100zM14 5.500c.7-.8 1.100-1.900 1-3-1 0-2.100.7-2.800 1.500-.6.700-1.200 1.800-1 2.900 1.100.1 2.100-.6 2.800-1.400z"/>
  </svg>
);

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!/\S+@\S+\.\S+/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setError("");
    // TODO: call your auth endpoint here
    navigate("/");
  };

  return (
    <div className={`min-h-screen ${theme.page}`}>
      <div className="mx-auto flex min-h-screen max-w-[430px] flex-col px-6 pb-8 pt-12">
        <header className="text-center">
          <h1 className={`text-2xl font-bold ${theme.title}`}>Welcome back</h1>
          <p className={`mx-auto mt-2 max-w-[260px] text-sm ${theme.text}`}>
            Access your saved coaches and messages by logging in.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className={`mb-2 block text-sm font-semibold ${theme.label}`}>
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className={`h-12 w-full rounded-full border-0 px-5 text-sm outline-none focus:ring-2 ${theme.field}`}
            />
          </div>

          <div>
            <label htmlFor="password" className={`mb-2 block text-sm font-semibold ${theme.label}`}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`h-12 w-full rounded-full border-0 pl-5 pr-12 text-sm outline-none focus:ring-2 ${theme.field}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className={`absolute right-4 top-1/2 -translate-y-1/2 ${theme.text}`}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="peer sr-only"
              />
              <span
                className={`flex h-5 w-5 items-center justify-center rounded border-2 border-gray-300 ${
                  remember ? theme.checkOn : "bg-white"
                } peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2`}
              >
                {remember && <Check size={14} className="text-white" strokeWidth={3} />}
              </span>
              <span className={`text-sm ${theme.label}`}>Remember me</span>
            </label>
            <Link to="/forgot-password" className={`text-sm font-medium ${theme.link}`}>
              Forgot password?
            </Link>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className={`h-12 w-full rounded-full text-sm font-semibold transition-colors ${theme.primaryBtn}`}
          >
            Sign in
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <span className={`h-px flex-1 ${theme.divider}`} />
          <span className={`text-xs font-medium ${theme.text}`}>OR</span>
          <span className={`h-px flex-1 ${theme.divider}`} />
        </div>

        <div className="space-y-3">
          <button
            type="button"
            className={`flex h-12 w-full items-center justify-center gap-3 rounded-full text-sm font-medium transition-colors ${theme.secondaryBtn}`}
          >
            <GoogleIcon /> Continue with Google
          </button>
          <button
            type="button"
            className={`flex h-12 w-full items-center justify-center gap-3 rounded-full text-sm font-medium transition-colors ${theme.secondaryBtn}`}
          >
            <AppleIcon /> Continue with Apple
          </button>
        </div>

        <p className={`mt-auto pt-10 text-center text-sm ${theme.text}`}>
          Don't have an account?{" "}
          <Link to="/signup" className={`font-semibold ${theme.title}`}>
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}