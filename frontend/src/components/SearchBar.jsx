import { Search, X } from "lucide-react";

/**
 * Controlled search input.
 * onChange fires on every keystroke. onSubmit fires on Enter / keyboard "search".
 */
export default function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = "Search coaches or topics...",
}) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value.trim());
      }}
      className="relative"
    >
      <Search
        size={20}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        // text-base (16px) prevents iOS from zooming into the input.
        className="h-12 w-full rounded-full border border-slate-200 bg-white pl-12 pr-12 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 active:scale-95"
        >
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </form>
  );
}