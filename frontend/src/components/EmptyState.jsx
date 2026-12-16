import { SearchX } from "lucide-react";

export default function EmptyState({ onClear }) {
  return (
    <div role="status" className="flex flex-col items-center rounded-2xl bg-white px-6 py-10 text-center shadow-sm">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
        <SearchX size={28} aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">No coaches match your filters</h3>
      <p className="mt-1 text-sm text-slate-500">Try removing a filter or broadening your search.</p>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 min-h-[44px] rounded-full bg-brand px-6 font-semibold text-white active:scale-95"
      >
        Clear filters
      </button>
    </div>
  );
}