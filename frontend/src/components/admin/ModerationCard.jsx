import { useState } from "react";

const TONES = {
  primary: "bg-brand text-white",
  danger: "border border-rose-300 text-rose-600",
  default: "border border-slate-300 text-slate-700",
};

/** A list card with admin actions. An action with `needsReason` first asks for a short reason. */
export default function ModerationCard({ children, actions = [] }) {
  const [active, setActive] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action, text) => {
    setBusy(true);
    setError("");
    try {
      await action.run(text);
      setActive(null);
      setReason("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const choose = (action) => (action.needsReason || action.askNote ? (setActive(action), setError("")) : run(action, ""));

  const submit = (e) => {
    e.preventDefault();
    if (active.needsReason && reason.trim().length < 5) return setError("Add a short reason (at least 5 characters).");
    run(active, reason.trim());
  };

  return (
    <li className="rounded-2xl bg-white p-4 shadow-sm">
      {children}

      {active ? (
        <form onSubmit={submit} className="mt-3 space-y-2">
          <label className="block text-sm font-medium text-slate-700" htmlFor="mod-reason">
            {active.label}: {active.needsReason ? "reason" : "note (optional)"}
          </label>
          <textarea
            id="mod-reason"
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className={`h-11 flex-1 rounded-full text-sm font-semibold ${TONES[active.tone ?? "primary"]}`}>
              {busy ? "Saving..." : `Confirm ${active.label.toLowerCase()}`}
            </button>
            <button type="button" onClick={() => setActive(null)} className="h-11 rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        actions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={busy}
                onClick={() => choose(a)}
                className={`h-11 rounded-full px-4 text-sm font-semibold active:scale-95 ${TONES[a.tone ?? "default"]}`}
              >
                {a.label}
              </button>
            ))}
          </div>
        )
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm text-rose-600">
          {error}
        </p>
      )}
    </li>
  );
}