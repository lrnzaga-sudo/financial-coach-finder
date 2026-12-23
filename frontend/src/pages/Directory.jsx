import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, SlidersHorizontal } from "lucide-react";
import { COACHES } from "../data/coaches.js";
import { useFavorites } from "../hooks/useFavorites.js";
import SearchBar from "../components/SearchBar.jsx";
import ChipRow, { Chip } from "../components/ChipRow.jsx";
import CoachCard from "../components/CoachCard.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import FilterSheet from "../components/FilterSheet.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import MenuButton from "../components/MenuButton.jsx";
import CoachBanner from "../components/CoachBanner.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { useCoaches } from "../hooks/useCoaches.js";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { pinFeatured } from "../lib/featured.js";
import {
  PRICE_MAX,
  parseFilters,
  toParams,
  filterCoaches,
  countActiveFilters,
} from "../lib/filters.js";

const SORT_OPTIONS = [
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

function sortCoaches(list, sort) {
  const copy = [...list];
  if (sort === "rating") copy.sort((a, b) => b.rating - a.rating);
  if (sort === "price-asc") copy.sort((a, b) => a.hourlyRate - b.hourlyRate);
  if (sort === "price-desc") copy.sort((a, b) => b.hourlyRate - a.hourlyRate);
  return copy;
}

const toggleIn = (list, value) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function Directory() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { coaches } = useCoaches();
  const featuredIds = useFeaturedIds();

  // URL is the source of truth for filters, so results are shareable.
  const filters = useMemo(() => parseFilters(params), [params]);
  const update = (patch) => setParams(toParams({ ...filters, ...patch }), { replace: true });

  const [searchText, setSearchText] = useState(filters.q);
  const [sort, setSort] = useState("rating");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { isSaved, toggle: toggleSave } = useFavorites();

  // Live search, debounced 250ms before it writes to the URL.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchText !== filters.q) update({ q: searchText });
    }, 250);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Simulated initial load to show skeletons.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(timer);
  }, []);

  const results = useMemo(() => {
    const sorted = sortCoaches(filterCoaches(coaches, filters), sort);
    // Featured coaches are pinned only under the default sort, never under the price sorts.
    return sort === "rating" ? pinFeatured(sorted, featuredIds) : sorted;
  }, [coaches, filters, sort, featuredIds]);

  const activeCount = countActiveFilters(filters);
  const isUnder100 = filters.max <= 100;

  const clearAll = () => {
    setSearchText("");
    setParams(new URLSearchParams(), { replace: true });
  };

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  return (
    <div className="min-h-dvh pb-32">
      <header className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-3">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <h1 className="text-lg font-semibold">Find your coach</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/join"
            className="hidden min-[400px]:inline-flex h-11 items-center rounded-full border border-brand-deep/30 px-4 text-sm font-semibold text-brand-deep active:scale-95"
          >
            For Coaches
          </Link>
          <MenuButton />
        </div>
      </header>

      {/* Sticky search + chips */}
      <div className="sticky top-0 z-20 space-y-3 bg-lavender/95 px-5 pb-3 pt-1 backdrop-blur">
        <SearchBar value={searchText} onChange={setSearchText} placeholder="Search coaches or topics..." />

        <ChipRow label="Quick filters">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            aria-label={`Open filters${activeCount ? `, ${activeCount} active` : ""}`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white active:scale-95"
          >
            <SlidersHorizontal size={20} aria-hidden="true" />
            {activeCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1 text-[11px] font-semibold text-brand ring-2 ring-brand">
                {activeCount}
              </span>
            )}
          </button>

          <Chip active={filters.sessionType === "remote"} onClick={() => update({ sessionType: filters.sessionType === "remote" ? "any" : "remote" })}>
            Remote
          </Chip>
          <Chip active={filters.sessionType === "in-person"} onClick={() => update({ sessionType: filters.sessionType === "in-person" ? "any" : "in-person" })}>
            In-person
          </Chip>
          <Chip active={isUnder100} onClick={() => update({ max: isUnder100 ? PRICE_MAX : 100 })}>
            Under $100
          </Chip>
          <Chip active={filters.specialties.includes("Debt")} onClick={() => update({ specialties: toggleIn(filters.specialties, "Debt") })}>
            Debt
          </Chip>
          <Chip active={filters.specialties.includes("Investing")} onClick={() => update({ specialties: toggleIn(filters.specialties, "Investing") })}>
            Investing
          </Chip>
        </ChipRow>
      </div>

      {/* Results header */}
      <div className="flex items-center justify-between px-5 pt-4">
        <div>
          <h2 className="font-semibold text-slate-900">Recommended Coaches</h2>
          <p className="text-sm text-slate-500" aria-live="polite">
            {loading ? "Loading…" : `${results.length} ${results.length === 1 ? "coach" : "coaches"}`}
          </p>
        </div>

        <label className="relative">
          <span className="sr-only">Sort coaches</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 appearance-none rounded-full border border-slate-200 bg-white pl-4 pr-9 text-sm font-medium text-slate-700 focus:border-brand focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
        </label>
      </div>

      {/* List */}
      <section className="space-y-4 px-5 pt-4">
        {loading ? (
          <div role="status" aria-label="Loading coaches" className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : results.length === 0 ? (
          <EmptyState onClear={clearAll} />
        ) : (
          results.map((coach) => (
            <CoachCard
              key={coach.id}
              coach={coach}
              saved={isSaved(coach.id)}
              onToggleSave={toggleSave}
            />
          ))
        )}
      </section>

      {/* Note for coaches browsing the directory */}
      {!loading && (
        <div className="px-5 pt-6">
          <CoachBanner variant="note" />
        </div>
      )}

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        onApply={(next) => setParams(toParams(next), { replace: true })}
        coaches={coaches}
      />

      <SiteFooter />
      
      <BottomTabBar />
    </div>
  );
}