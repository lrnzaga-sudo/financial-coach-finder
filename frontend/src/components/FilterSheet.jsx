import { useEffect, useRef, useState } from "react";
import { X, MapPin } from "lucide-react";
import { Chip } from "./ChipRow.jsx";
import {
  SPECIALTIES,
  LANGUAGES,
  PRICE_MAX,
  PRICE_STEP,
  DEFAULT_FILTERS,
  filterCoaches,
} from "../lib/filters.js";

const SESSION_OPTIONS = [
  ["any", "Any"],
  ["remote", "Remote"],
  ["in-person", "In-person"],
];

/**
 * Bottom sheet for full filtering. Edits a local draft and only commits
 * on "Show N results". Closes on backdrop tap or swipe-down on the handle.
 */
export default function FilterSheet({ open, onClose, filters, onApply, coaches }) {
  const [draft, setDraft] = useState(filters);
  const touchStartY = useRef(null);

  // Reset the draft from the committed filters each time the sheet opens.
  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  // Stop the page behind the sheet from scrolling while it is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = (key, value) =>
    set({
      [key]: draft[key].includes(value)
        ? draft[key].filter((v) => v !== value)
        : [...draft[key], value],
    });

  const count = filterCoaches(coaches, draft).length;
  const remote = draft.sessionType === "remote";
  const pct = (v) => (v / PRICE_MAX) * 100;

  const onTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const onTouchEnd = (e) => {
    if (touchStartY.current !== null && e.changedTouches[0].clientY - touchStartY.current > 80) {
      onClose();
    }
    touchStartY.current = null;
  };

  return (
    <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`}>
      {/* Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-slate-900/40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Sheet */}
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-title"
        aria-hidden={!open}
        className={`absolute bottom-0 left-1/2 flex max-h-[85vh] w-full max-w-[430px] -translate-x-1/2 flex-col rounded-t-3xl bg-white shadow-2xl transition-transform duration-300 ${
          open ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* Swipe-down handle */}
        <div
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          aria-hidden="true"
          className="flex h-11 shrink-0 cursor-grab items-center justify-center"
        >
          <span className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <header className="flex shrink-0 items-center justify-between px-5 pb-2">
          <h2 id="filter-title" className="text-lg font-semibold">
            Filters
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pb-4">
          {/* Specialty */}
          <fieldset>
            <legend className="mb-3 font-semibold text-slate-900">Specialty</legend>
            <div className="flex flex-wrap gap-2">
              {SPECIALTIES.map((s) => (
                <Chip key={s} active={draft.specialties.includes(s)} onClick={() => toggle("specialties", s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </fieldset>

          {/* Price range */}
          <fieldset>
            <legend className="mb-1 font-semibold text-slate-900">Price per session</legend>
            <p className="mb-3 text-sm text-slate-500">
              ${draft.min} – {draft.max >= PRICE_MAX ? `$${PRICE_MAX}+` : `$${draft.max}`}
            </p>
            <div className="relative h-11">
              <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-slate-200" />
              <div
                className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand"
                style={{ left: `${pct(draft.min)}%`, right: `${100 - pct(draft.max)}%` }}
              />
              <input
                type="range"
                className="range-input"
                min={0}
                max={PRICE_MAX}
                step={PRICE_STEP}
                value={draft.min}
                aria-label="Minimum price per session"
                onChange={(e) => set({ min: Math.min(Number(e.target.value), draft.max - PRICE_STEP) })}
              />
              <input
                type="range"
                className="range-input"
                min={0}
                max={PRICE_MAX}
                step={PRICE_STEP}
                value={draft.max}
                aria-label="Maximum price per session"
                onChange={(e) => set({ max: Math.max(Number(e.target.value), draft.min + PRICE_STEP) })}
              />
            </div>
          </fieldset>

          {/* Language */}
          <fieldset>
            <legend className="mb-3 font-semibold text-slate-900">Language</legend>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <Chip key={l} active={draft.languages.includes(l)} onClick={() => toggle("languages", l)}>
                  {l}
                </Chip>
              ))}
            </div>
          </fieldset>

          {/* Session type */}
          <fieldset>
            <legend className="mb-3 font-semibold text-slate-900">Session type</legend>
            <div role="radiogroup" aria-label="Session type" className="grid grid-cols-3 rounded-full bg-slate-100 p-1">
              {SESSION_OPTIONS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={draft.sessionType === value}
                  onClick={() => set({ sessionType: value })}
                  className={`min-h-[44px] rounded-full text-sm font-medium transition active:scale-95 ${
                    draft.sessionType === value ? "bg-white text-brand shadow-sm" : "text-slate-500"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Location: disabled for remote-only */}
          <fieldset>
            <legend className="mb-3 font-semibold text-slate-900">Location</legend>
            <label className="block">
              <span className="sr-only">City or region</span>
              <div className={`relative ${remote ? "opacity-40" : ""}`}>
                <MapPin
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  disabled={remote}
                  value={draft.location}
                  onChange={(e) => set({ location: e.target.value })}
                  placeholder="City or region"
                  className="h-12 w-full rounded-full border border-slate-200 pl-11 pr-4 text-base focus:border-brand focus:outline-none disabled:bg-slate-50"
                />
              </div>
            </label>
          </fieldset>
        </div>

        <footer className="flex shrink-0 items-center gap-3 border-t border-slate-100 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_FILTERS })}
            className="min-h-[44px] px-3 font-semibold text-brand active:scale-95"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="h-12 flex-1 rounded-full bg-brand font-semibold text-white active:scale-95"
          >
            Show {count} results
          </button>
        </footer>
      </section>
    </div>
  );
}