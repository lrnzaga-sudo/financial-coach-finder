import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  ShieldCheck,
  Receipt,
  MessageCircle,
  CalendarClock,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import SearchBar from "../components/SearchBar.jsx";
import ChipRow, { Chip } from "../components/ChipRow.jsx";
import CoachCard from "../components/CoachCard.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import CoachBanner from "../components/CoachBanner.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import SideMenu from "../components/SideMenu.jsx";
import { useFavorites } from "../hooks/useFavorites.js";
import { useCoaches } from "../hooks/useCoaches.js";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { useLanding } from "../hooks/useLanding.js";
import { pinFeatured } from "../lib/featured.js";
import NotificationsLink from "../components/NotificationsLink.jsx";

const ICONS = { ShieldCheck, Receipt, MessageCircle, CalendarClock };

export default function Landing() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const { isSaved, toggle: toggleSave } = useFavorites();
  const { landing } = useLanding();
  const { hero, valueProps, stats, steps, topics, closingCta, disclaimer } = landing;

  // The API chooses the featured coaches. Until it answers (or if it is down), use the local list.
  const { coaches } = useCoaches();
  const featuredIds = useFeaturedIds();
  const localFeatured = useMemo(
    () => pinFeatured(coaches, featuredIds, { slots: 3 }).slice(0, 3),
    [coaches, featuredIds]
  );
  const featured = landing.featuredCoaches?.length ? landing.featuredCoaches.slice(0, 3) : localFeatured;
  const hasPaidPlacement = featured.some((c) => c.isFeatured ?? featuredIds.has(String(c.id)));

  const submitSearch = (value) => {
    navigate(value ? `/coaches?q=${encodeURIComponent(value)}` : "/coaches");
  };

  return (
    <div className="min-h-dvh pb-32">
      <header className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-2">
        <Link to="/" className="text-xl font-bold text-brand">
          CoachFinder
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/join"
            className="inline-flex h-11 items-center rounded-full border border-brand-deep/30 px-4 text-sm font-semibold text-brand-deep active:scale-95"
          >
            For Coaches
          </Link>
          <NotificationsLink />
          <button
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="side-menu"
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
          >
            <Menu size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <SideMenu open={menuOpen} onClose={closeMenu} />

      <main>
        {/* Hero */}
        <section aria-labelledby="hero-title" className="px-5 pt-4">
          <h1 id="hero-title" className="text-3xl font-semibold leading-tight text-slate-900">
            {hero.headline}
          </h1>
          <p className="mt-3 text-base text-slate-500">{hero.subheadline}</p>

          <div className="mt-6">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={submitSearch}
              placeholder={hero.searchPlaceholder}
            />
          </div>

          <p className="mt-3 text-sm text-slate-500">{hero.trustLine}</p>

          <div className="mt-4">
            <ChipRow label="Popular topics">
              {topics.map((topic) => (
                <Chip key={topic.label} onClick={() => navigate(`/coaches?${topic.params}`)}>
                  {topic.label}
                </Chip>
              ))}
            </ChipRow>
          </div>

          {stats?.coaches > 0 && (
            <dl
              aria-label="CoachFinder at a glance"
              className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-white p-4 text-center shadow-sm"
            >
              <div>
                <dt className="text-xs text-slate-500">Coaches</dt>
                <dd className="text-lg font-bold text-slate-900">{stats.coaches}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Rates from</dt>
                <dd className="text-lg font-bold text-slate-900">${stats.startingRate}/hr</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Specialties</dt>
                <dd className="text-lg font-bold text-slate-900">{stats.specialties}</dd>
              </div>
            </dl>
          )}
        </section>

        {/* Value props */}
        <section aria-label="Why CoachFinder" className="mt-8 space-y-3 px-5">
          {valueProps.map(({ key, icon, title, text }) => {
            const Icon = ICONS[icon] ?? ShieldCheck;
            return (
              <div key={key} className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon size={22} aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">{title}</h2>
                  <p className="mt-0.5 text-sm text-slate-500">{text}</p>
                </div>
              </div>
            );
          })}
        </section>

        {/* Featured coaches */}
        {featured.length > 0 && (
          <section aria-labelledby="featured-title" className="mt-10 px-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="featured-title" className="text-xl font-semibold text-slate-900">
                Featured Coaches
              </h2>
              <Link
                to="/coaches"
                className="flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand active:scale-95"
              >
                View All
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className="space-y-4">
              {featured.map((coach, index) => (
                <CoachCard
                  key={coach.id}
                  coach={coach}
                  variant={index === 0 ? "featured" : "default"}
                  promoted={coach.isFeatured}
                  saved={isSaved(coach.id)}
                  onToggleSave={toggleSave}
                />
              ))}
            </div>

            {hasPaidPlacement && (
              <p className="mt-3 text-xs text-slate-500">Coaches with the Featured label pay for placement.</p>
            )}
          </section>
        )}

        {/* How it works */}
        <section aria-labelledby="how-title" className="mt-10 px-5">
          <h2 id="how-title" className="mb-4 text-xl font-semibold text-slate-900">
            How it works
          </h2>
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={step.title} className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand font-semibold text-white">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-500">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Coach recruitment banner */}
        <div className="mt-10 px-5">
          <CoachBanner />
        </div>

        {/* Closing CTA */}
        <section aria-labelledby="cta-title" className="mt-10 px-5">
          <div className="rounded-3xl bg-brand-deep p-6 text-white shadow-lg shadow-brand-deep/30">
            <h2 id="cta-title" className="text-2xl font-semibold leading-snug">
              {closingCta.title}
            </h2>
            <Link
              to={closingCta.href}
              className="mt-5 flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand active:scale-95"
            >
              {closingCta.label}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-4 text-center text-xs text-slate-500">{disclaimer}</p>
        </section>
      </main>

      <SiteFooter />
      <BottomTabBar />
    </div>
  );
}