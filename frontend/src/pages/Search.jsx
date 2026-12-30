import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Search as SearchIcon } from "lucide-react";
import CoachListCard from "../components/CoachListCard.jsx";
import { useCoaches } from "../hooks/useCoaches.js";
import { DEFAULT_FILTERS, filterCoaches } from "../lib/filters.js";

const FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif';

export default function Search() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const { coaches, loading, error } = useCoaches();
  
  // Only Enter saves the query to the URL. Results show while the box matches it.
  const submitted = (params.get("q") ?? "").trim();
  const text = query.trim() === submitted ? submitted : "";

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    setQuery(q);
    setParams(q ? { q } : {}, { replace: true });
    document.activeElement?.blur(); // closes the phone keyboard
  };

  const results = useMemo(
    () => (text ? filterCoaches(coaches, { ...DEFAULT_FILTERS, q: text }).sort((a, b) => b.rating - a.rating) : []),
    [coaches, text]
  );

  // Go home instead if this page was opened directly.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate("/"));

  return (
    <div className="min-h-dvh pb-8" style={{ fontFamily: FONT }}>
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-slate-200 bg-lavender/95 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+8px)] backdrop-blur">
        <button type="button" onClick={goBack} aria-label="Go back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full active:scale-95">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <form role="search" onSubmit={handleSubmit} className="flex-1">
            <label className="relative block">
                <span className="sr-only">Search coaches or topics</span>
                <SearchIcon size={18} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                type="search"
                autoFocus
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search coaches or topics..."
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
            </label>
        </form>
      </header>

      <main className="space-y-4 px-5 pt-4">
        <h1 className="sr-only">Search</h1>
        {error ? (
          <p role="alert" className="text-center text-sm text-rose-700">{error}</p>
        ) : !text ? (
          <p className="text-center text-sm text-slate-600">
            {query.trim() ? "Press Enter to search." : "Search by name, topic or city."}
          </p>
        ) : loading ? (
          <p role="status" className="text-center text-sm text-slate-600">Loading…</p>
        ) : results.length === 0 ? (
          <p role="status" className="text-center text-sm text-slate-600">No coaches match “{text}”.</p>
        ) : (
          results.map((coach) => <CoachListCard key={coach.id} coach={coach} />)
        )}
      </main>
    </div>
  );
}