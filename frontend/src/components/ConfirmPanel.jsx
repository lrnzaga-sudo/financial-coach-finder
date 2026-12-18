import { useId } from "react";

/** Inline confirmation for destructive actions (no window.confirm on mobile). */
export default function ConfirmPanel({ title, message, confirmLabel, onConfirm, onCancel, busy = false }) {
  const titleId = useId();
  const messageId = useId();

  return (
    <div
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
      className="rounded-2xl border border-rose-200 bg-rose-50 p-4"
    >
      <h3 id={titleId} className="font-semibold text-slate-900">
        {title}
      </h3>
      <p id={messageId} className="mt-1 text-sm text-slate-600">
        {message}
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="h-11 flex-1 rounded-full border border-slate-300 bg-white text-sm font-semibold text-slate-700 active:scale-95 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="h-11 flex-1 rounded-full bg-rose-500 text-sm font-semibold text-white active:scale-95 disabled:opacity-60"
        >
          {busy ? "Working..." : confirmLabel}
        </button>
      </div>
    </div>
  );
}
