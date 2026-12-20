export default function StatusChips({ label, options, counts, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onChange(o.key)}
          aria-pressed={value === o.key}
          className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
            value === o.key ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
          }`}
        >
          {o.label} ({counts[o.key] ?? 0})
        </button>
      ))}
    </div>
  );
}