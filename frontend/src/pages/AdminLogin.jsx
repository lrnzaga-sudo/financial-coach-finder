import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import TextField from "../components/TextField.jsx";

export default function AdminLogin() {
  const { user, adminLogIn } = useAuth();
  const from = useLocation().state?.from;
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user?.role === "admin") return <Navigate to={from ?? "/admin"} replace />;
  if (user) return <Navigate to="/" replace />;

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await adminLogIn(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col justify-center bg-lavender px-5 py-10">
      <form onSubmit={submit} noValidate className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
        <div className="text-center">
          <ShieldCheck size={36} aria-hidden="true" className="mx-auto text-brand" />
          <h1 className="mt-2 text-xl font-bold text-slate-900">Admin sign in</h1>
          <p className="text-sm text-slate-500">For CoachFinder staff only.</p>
        </div>
        <TextField id="admin-email" label="Email" type="email" autoComplete="username" value={form.email} onChange={update("email")} />
        <TextField id="admin-password" label="Password" type="password" autoComplete="current-password" value={form.password} onChange={update("password")} />
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{error}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-brand font-semibold text-white active:scale-95 disabled:opacity-60">
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <Link to="/" className="mt-4 flex min-h-[44px] items-center justify-center text-sm text-brand">Back to CoachFinder</Link>
    </main>
  );
}