import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import TextField from "../components/TextField.jsx";
import { api } from "../services/apiClient.js";

function PasswordForm({ title, fields, path, extra = {}, button, children }) {
  const [values, setValues] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await api(path, { method: "POST", auth: false, body: { ...values, ...extra } });
      setMessage(res.message);
    } catch (err) {
      setError(Object.values(err.fields ?? {})[0] ?? err.message);
    }
    setBusy(false);
  };

  return (
    <div className="min-h-dvh bg-lavender">
      <PageHeader title={title} fallback="/login" />
      <form onSubmit={submit} className="space-y-4 px-5">
        {fields.map(([name, label, type]) => (
          <TextField key={name} id={name} label={label} type={type} required value={values[name] ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))} />
        ))}
        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-full bg-brand font-semibold text-white disabled:opacity-60">
          {button}
        </button>
        {children}
        <Link to="/login" className="block text-center text-sm font-semibold text-brand">Back to log in</Link>
      </form>
    </div>
  );
}

export function ForgotPassword() {
  return <PasswordForm title="Forgot password" path="/auth/forgot-password" button="Send reset link" fields={[["email", "Email", "email"]]} />;
}

export function ResetPassword() {
  const [params] = useSearchParams();
  return (
    <PasswordForm title="Reset password" path="/auth/reset-password" button="Save new password"
      extra={{ token: params.get("token"), email: params.get("email") }}
      fields={[["password", "New password", "password"], ["password_confirmation", "Confirm password", "password"]]} />
  );
}