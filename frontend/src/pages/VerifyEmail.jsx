import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../services/authService.js";
import { safeNext } from "../lib/nav.js";
import { Pencil } from "lucide-react";
import { api } from "../services/apiClient.js";

const LENGTH = 6;

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const email = params.get("email") ?? "";
  const token = params.get("token");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const post = (path, body) => api(path, { method: "POST", auth: false, body });

  const verify = async (value) => {
    setBusy(true);
    try {
      await verifyEmail({ token, email, code: value });
      const next = params.get("next");
      navigate(next ? safeNext(next) : "/profile", { replace: true });
    } catch (err) {
      setError(Object.values(err.fields ?? {})[0] ?? err.message);
      setCode("");
      setBusy(false);
    }
  };

  // Submits by itself once the sixth digit is in.
  const enter = (value) => {
    if (busy) return;
    const next = value.replace(/\D/g, "").slice(0, LENGTH);
    setCode(next);
    setError("");
    setNote("");
    if (next.length === LENGTH) verify(next);
  };

  const resend = async () => {
    setError("");
    setNote("");
    try {
      const res = await post(token ? "/auth/register/resend" : "/auth/email/resend", token ? { token } : { email });
      setCode("");
      setNote(res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-lavender px-6 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-[calc(env(safe-area-inset-top)+40px)]">
      <h1 className="text-3xl font-bold text-slate-900">Check your inbox</h1>
      <p className="mt-2 text-sm text-slate-500">We have sent you a verification code by email</p>

      <div className="mt-8 flex items-center justify-center gap-1">
        <span className="min-w-0 truncate text-sm text-slate-700">{email}</span>
        <Link to={token ? "/signup" : "/login"} aria-label="Change email" className="flex h-11 w-11 shrink-0 items-center justify-center text-brand">
          <Pencil size={18} aria-hidden="true" />
        </Link>
      </div>

      <div className="relative mt-4">
        {/* Invisible input so a physical keyboard and paste also work */}
        <input
          autoFocus
          value={code}
          onChange={(e) => enter(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={`${LENGTH}-digit verification code`}
          className="peer absolute inset-0 z-10 h-full w-full opacity-0"
        />
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: LENGTH }, (_, i) => (
            <div
              key={i}
              className={`flex h-16 min-w-0 flex-1 items-center justify-center rounded-2xl border-2 bg-white text-2xl font-semibold text-slate-900 shadow-sm ${
                i === code.length ? "border-brand" : "border-transparent"
              }`}
            >
              {code[i] ?? ""}
            </div>
          ))}
        </div>
      </div>

      <button type="button" onClick={resend} disabled={busy} className="mx-auto mt-6 min-h-[44px] px-4 text-sm font-semibold text-brand">
        Send again
      </button>

      <div className="min-h-[24px] text-center text-sm" aria-live="polite">
        {busy && <p className="text-slate-500">Checking...</p>}
        {error && <p className="text-rose-600">{error}</p>}
        {note && <p className="text-emerald-700">{note}</p>}
      </div>
    </div>
  );
}