/** Labelled text input with inline error or help text. */
export default function TextField({
  id,
  label,
  type = "text",
  value,
  onChange,
  error,
  help,
  autoComplete,
  inputMode,
  placeholder,
}) {
  const describedBy = error ? `${id}-error` : help ? `${id}-help` : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={`h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30 ${
          error ? "border-rose-400" : "border-slate-200 focus:border-brand"
        }`}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-500">
          {error}
        </p>
      ) : help ? (
        <p id={`${id}-help`} className="mt-1 text-xs text-slate-500">
          {help}
        </p>
      ) : null}
    </div>
  );
}
