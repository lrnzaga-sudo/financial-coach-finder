import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import CoachTile from "../components/CoachTile.jsx";
import SkeletonCard from "../components/SkeletonCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import TopBar from "../components/TopBar.jsx";
import CoachBanner from "../components/CoachBanner.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { useCoaches } from "../hooks/useCoaches.js";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { pinFeatured } from "../lib/featured.js";
import { apiEnabled } from "../services/apiClient.js";
import { SPECIALTIES, parseFilters, filterCoaches } from "../lib/filters.js";
import CoachListCard from "../components/CoachListCard.jsx";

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

const VERTICAL_COUNT = 20;

export default function Directory() {
  const [params, setParams] = useSearchParams();
  const { coaches, loading, error } = useCoaches();
  const localFeaturedIds = useFeaturedIds();
  const featuredIds = apiEnabled
    ? new Set(coaches.filter((c) => c.isFeatured).map((c) => String(c.id)))
    : localFeaturedIds;

  // URL is the source of truth for filters, so results are shareable.
  const filters = useMemo(() => parseFilters(params), [params]);

  const [sort, setSort] = useState("rating");

  // Top rated first, with featured coaches pinned.
  const results = useMemo(() => {
    const sorted = [...filterCoaches(coaches, filters)].sort((a, b) => b.rating - a.rating);
    return pinFeatured(sorted, featuredIds);
  }, [coaches, filters, featuredIds]);

  // One row per specialty. A coach appears in every category they cover.
  const categories = useMemo(() => {
    const all = [...new Set([...SPECIALTIES, ...results.flatMap((c) => c.specialties)])];
    const shown = filters.specialties.length ? all.filter((s) => filters.specialties.includes(s)) : all;
    const rows = shown
      .map((name) => ({ name, coaches: results.filter((c) => c.specialties.includes(name)) }))
      .filter((row) => row.coaches.length > 0);

    const other = results.filter((c) => c.specialties.length === 0);
    return other.length ? [...rows, { name: "Other", coaches: other }] : rows;
  }, [results, filters.specialties]);

  // Filters can still arrive in the URL, for example from a landing page category.
  const hasFilters = [...params.keys()].some((key) => key !== "q");

  const clearAll = () => setParams(new URLSearchParams(), { replace: true });

  return (
    <div className="min-h-dvh pb-32">
      <TopBar />
      <h1 className="px-5 pb-3 pt-4 text-2xl font-bold text-slate-900">Find Your Coach</h1>

      {/* Categories */}
      <div className="space-y-3 px-5 pt-4">
        {loading ? (
          <div role="status" aria-label="Loading coaches" className="space-y-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <p role="alert" className="text-center text-sm text-rose-600">{error}</p>
        ) : results.length === 0 ? (
          <EmptyState onClear={clearAll} />
        ) : (
          categories.map((row) => {
            const vertical = row.coaches.slice(0, VERTICAL_COUNT);
            const rest = row.coaches.slice(VERTICAL_COUNT);
            const horizontal = rest.length > 0 ? rest : vertical;

            return (
              <section key={row.name} aria-label={row.name}>
                {/* 1. Vertical grid, no label */}
                <ul className="space-y-3">
                  {vertical.map((coach) => (
                    <li key={coach.id}>
                      <CoachListCard coach={coach} promoted={apiEnabled ? coach.isFeatured : undefined} />
                    </li>
                  ))}
                </ul>

                {/* 2. Category label */}
                <h3 className="mt-10 text-xl font-semibold text-slate-900">{row.name}</h3>

                {/* 3. Horizontal row */}
                <ul className="-mx-5 mb-6 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pt-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {horizontal.map((coach) => (
                    <li key={coach.id} className="w-[42%] shrink-0 snap-start">
                      <CoachTile coach={coach} promoted={apiEnabled ? coach.isFeatured : undefined} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>

      {/* Note for coaches browsing the directory */}
      {!loading && (
        <div className="px-5 pt-6">
          <CoachBanner variant="note" />
        </div>
      )}

      <SiteFooter />

      <BottomTabBar />
    </div>
  );
}