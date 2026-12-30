import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu, Search, ShieldCheck, Receipt, MessageCircle, CalendarClock, ArrowRight, ChevronRight, SlidersHorizontal,
  Star, Bookmark, User, PiggyBank, CreditCard, TrendingUp, Home, Briefcase, Wallet, Compass,
} from "lucide-react";
import SearchBar from "../components/SearchBar.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import CoachBanner from "../components/CoachBanner.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { VerifiedCredentials } from "../components/CredentialBadge.jsx";
import FeaturedBadge from "../components/growth/FeaturedBadge.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useFavorites } from "../hooks/useFavorites.js";
import { useCoaches } from "../hooks/useCoaches.js";
import { useFeaturedIds } from "../hooks/useSubscription.js";
import { useImpression } from "../hooks/useTracking.js";
import { useLanding } from "../hooks/useLanding.js";
import { pinFeatured } from "../lib/featured.js";
import { initials } from "../lib/format.js";
import TopBar from "../components/TopBar.jsx";

const ICONS = { ShieldCheck, Receipt, MessageCircle, CalendarClock };

// Picks a tile icon from the topic's name.
const TOPIC_ICONS = [
  [/debt|credit/i, CreditCard],
  [/sav|retire/i, PiggyBank],
  [/invest|wealth/i, TrendingUp],
  [/home|house|mortgage/i, Home],
  [/business|career|tax/i, Briefcase],
  [/budget|money/i, Wallet],
];
const topicIcon = (label) => TOPIC_ICONS.find(([pattern]) => pattern.test(label))?.[1] ?? Compass;

function SectionTitle({ id, title, to }) {
  return (
    <div className="mb-1 flex items-center justify-between gap-3">
      <h2 id={id} className="text-lg font-semibold text-slate-900">{title}</h2>
      {to && (
        <Link to={to} className="flex min-h-[44px] shrink-0 items-center gap-1 text-sm font-semibold text-brand">
          See all <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function TopCoach({ coach, saved, promoted, onToggleSave }) {
  const impressionRef = useImpression(coach.id);

  return (
    <li ref={impressionRef} className="relative flex gap-3 rounded-3xl bg-white p-3 shadow-sm">
      <img src={coach.photo} alt="" loading="lazy" className="h-28 w-24 shrink-0 rounded-2xl bg-lavender object-cover" />
      <div className="min-w-0 flex-1">
        {promoted && <FeaturedBadge className="mb-1" />}
        <h3 className="truncate pr-9 font-semibold text-slate-900">
          <Link to={`/coaches/${coach.id}`} className="after:absolute after:inset-0 after:rounded-3xl">
            {coach.name}
          </Link>
        </h3>
        <p className="truncate text-sm text-slate-500">{coach.specialties?.[0] ?? coach.credentials}</p>
        <VerifiedCredentials coachId={coach.id} compact className="mt-1" />
        <p className="mt-1 flex items-center gap-1 text-sm">
          <Star size={14} aria-hidden="true" className="fill-amber-400 text-amber-400" />
          {coach.reviewCount > 0 ? (
            <>
              <span className="font-semibold">{Number(coach.rating).toFixed(1)}</span>
              <span className="text-slate-400">({coach.reviewCount})</span>
            </>
          ) : (
            <span className="text-slate-500">New</span>
          )}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          <span className="font-semibold text-brand">${coach.hourlyRate}</span> / session
        </p>
      </div>
      <button
        type="button"
        onClick={() => onToggleSave(coach.id)}
        aria-pressed={saved}
        aria-label={`${saved ? "Unsave" : "Save"} ${coach.name}`}
        className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full"
      >
        <Bookmark size={19} aria-hidden="true" className={saved ? "fill-brand text-brand" : "text-slate-400"} />
      </button>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 text-brand">
        <ChevronRight size={18} />
      </span>
    </li>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const { isSaved, toggle: toggleSave } = useFavorites();
  const { landing } = useLanding();
  const { hero, valueProps, stats, steps, topics, closingCta, disclaimer } = landing;

  // The API chooses the featured coaches. Until it answers (or if it is down), use the local list.
  const { coaches } = useCoaches();
  const featuredIds = useFeaturedIds();
  const localFeatured = useMemo(() => pinFeatured(coaches, featuredIds, { slots: 3 }).slice(0, 3), [coaches, featuredIds]);
  const featured = landing.featuredCoaches?.length ? landing.featuredCoaches.slice(0, 3) : localFeatured;
  const isPromoted = (c) => c.isFeatured ?? featuredIds.has(String(c.id));

  const submitSearch = (value) => navigate(value ? `/coaches?q=${encodeURIComponent(value)}` : "/coaches");

  return (
    <div
      className="min-h-dvh"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif' }}
    >
      <TopBar />

      <main className="space-y-5 px-5 pt-4">
        <div>
          <p className="truncate text-2xl font-bold text-slate-900">
            Hello, {user ? user.name.split(" ")[0] : "there"} <span aria-hidden="true">👋</span>
          </p>
          <p className="text-sm text-slate-500">Take charge of your money today.</p>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <SearchBar value={query} onChange={setQuery} onSubmit={submitSearch} placeholder={hero.searchPlaceholder} />
            </div>
            <Link to="/coaches" aria-label="Browse with filters" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-sm active:scale-95">
              <SlidersHorizontal size={20} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-brand-deep p-4 text-white shadow-md shadow-brand/25">
          <div aria-hidden="true" className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10" />
          <CalendarClock aria-hidden="true" size={68} strokeWidth={1.25} className="absolute -bottom-2 -right-2 text-white/20" />
          <div className="relative">
            <h1 id="hero-title" className="max-w-[90%] text-lg font-bold leading-snug">{hero.headline}</h1>
            <p className="mt-1 line-clamp-2 max-w-[85%] text-xs text-white/85">{hero.subheadline}</p>
            <Link to="/coaches" className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-brand active:scale-95">
              Find a coach <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>

        {topics.length > 0 && (
          <section aria-labelledby="topics-title">
            <SectionTitle id="topics-title" title="What can we help with?" to="/coaches" />
            <ul className="no-scrollbar -mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 py-1">
              {topics.map((topic) => {
                const Icon = topicIcon(topic.label);
                return (
                  <li key={topic.label} className="w-[22%] min-w-[78px] shrink-0 snap-start">
                    <button type="button" onClick={() => navigate(`/coaches?${topic.params}`)} className="flex h-full w-full flex-col items-center gap-2 rounded-2xl bg-white px-1 py-3 shadow-sm active:scale-95">
                      <Icon size={26} aria-hidden="true" className="text-brand" />
                      <span className="break-words text-center text-xs font-medium leading-tight text-slate-700">{topic.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {featured.length > 0 && (
          <section aria-labelledby="featured-title">
            <SectionTitle id="featured-title" title="Top coaches" to="/coaches" />
            <ul className="space-y-3">
              {featured.map((coach) => (
                <TopCoach key={coach.id} coach={coach} promoted={isPromoted(coach)} saved={isSaved(coach.id)} onToggleSave={toggleSave} />
              ))}
            </ul>
            {featured.some(isPromoted) && <p className="mt-3 text-xs text-slate-500">Coaches with the Featured label pay for placement.</p>}
          </section>
        )}

        {stats?.coaches > 0 && (
          <dl aria-label="CoachFinder at a glance" className="grid grid-cols-3 gap-2 rounded-3xl bg-white p-4 text-center shadow-sm">
            {[["Coaches", stats.coaches], ["Rates from", `$${stats.startingRate}/hr`], ["Specialties", stats.specialties]].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-500">{label}</dt>
                <dd className="text-lg font-bold text-brand">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <section aria-labelledby="why-title">
          <SectionTitle id="why-title" title="Why CoachFinder" />
          <ul className="grid grid-cols-2 gap-3">
            {valueProps.map(({ key, icon, title, text }) => {
              const Icon = ICONS[icon] ?? ShieldCheck;
              return (
                <li key={key} className="rounded-2xl bg-white p-4 shadow-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-xs text-slate-500">{text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="how-title">
          <SectionTitle id="how-title" title="How it works" />
          <ol className="divide-y divide-slate-100 rounded-3xl bg-white px-4 shadow-sm">
            {steps.map((step, i) => (
              <li key={step.title} className="flex items-start gap-3 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-semibold text-brand">{i + 1}</span>
                <div>
                  <h3 className="font-semibold text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-500">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <CoachBanner />

        <section aria-labelledby="cta-title">
          <div className="rounded-3xl bg-brand-deep p-6 text-white">
            <h2 id="cta-title" className="text-xl font-semibold leading-snug">{closingCta.title}</h2>
            <Link to={closingCta.href} className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand active:scale-95">
              {closingCta.label} <ArrowRight size={18} aria-hidden="true" />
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