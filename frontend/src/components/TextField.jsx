/** Labelled text input with inline error or help text.
 *  variant="outlined" (default) keeps the original look for other forms.
 *  variant="filled" is the soft pill style used on the auth screen.
 *  rightSlot renders an element (e.g. a show/hide button) inside the input. */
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
  variant = "outlined",
  rightSlot,
}) {
  const describedBy = error ? `${id}-error` : help ? `${id}-help` : undefined;
  const filled = variant === "filled";

  const base =
    "w-full text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/30";
  const look = filled
    ? `h-14 rounded-full border bg-lavender px-5 focus:bg-white ${
        error ? "border-rose-400" : "border-transparent focus:border-brand"
      }`
    : `h-12 rounded-xl border bg-white px-4 ${
        error ? "border-rose-400" : "border-slate-200 focus:border-brand"
      }`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">
        {label}
      </label>
      <div className="relative">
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
          className={`${base} ${look} ${rightSlot ? "pr-14" : ""}`}
        />
        {rightSlot && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className={`mt-1 text-xs text-rose-500 ${filled ? "px-2" : ""}`}>
          {error}
        </p>
      ) : help ? (
        <p id={`${id}-help`} className={`mt-1 text-xs text-slate-500 ${filled ? "px-2" : ""}`}>
          {help}
        </p>
      ) : null}
    </div>
  );
}