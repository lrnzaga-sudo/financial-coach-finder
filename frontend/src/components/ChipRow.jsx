/** Horizontally scrolling row of chips with the scrollbar hidden. */
export default function ChipRow({ children, label }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1"
    >
      {children}
    </div>
  );
}

/** Single chip. Filled violet when active, white with border when inactive. */
export function Chip({ active = false, onClick, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full border px-4 text-sm font-medium transition active:scale-95 ${
        active
          ? "border-brand bg-brand text-white"
          : "border-slate-200 bg-white text-slate-700"
      }`}
      {...rest}
    >
      {children}
    </button>
  );
}