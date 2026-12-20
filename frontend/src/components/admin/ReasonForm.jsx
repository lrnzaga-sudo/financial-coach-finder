import { useId, useState } from "react";

/** Textarea + confirm/cancel for any admin action that needs a written reason. */
export default function ReasonForm({
  label = "Reason",
  submitLabel = "Submit",
  minLength = 5,
  onSubmit,
  onCancel,
}) {
  const id = useId();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = reason.trim();
    if (text.length < minLength) {
      setError(`Add a short reason (at least ${minLength} characters).`);
      return;
    }
    try {
      onSubmit(text);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">
        {label}
      </label>
      <textarea
        id={id}
        rows={3}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
          setError("");
        }}
        aria-invalid={Boolean(error)}
        className="w-full resize-none rounded-2xl border border-transparent bg-lavender px-4 py-3 text-base text-slate-900 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
      />
      {error && (
        <p role="alert" className="mt-1 text-xs text-rose-500">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-3">
        <button
          type="submit"
          className="flex h-12 flex-1 items-center justify-center rounded-full bg-rose-500 font-semibold text-white transition active:scale-95"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-12 rounded-full bg-lavender px-5 font-semibold text-slate-900 transition active:scale-95"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}