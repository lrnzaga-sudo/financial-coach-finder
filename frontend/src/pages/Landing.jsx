import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, ShieldCheck, Receipt, MessageCircle, ArrowRight, ChevronRight } from "lucide-react";
import SearchBar from "../components/SearchBar.jsx";
import ChipRow, { Chip } from "../components/ChipRow.jsx";
import CoachCard from "../components/CoachCard.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";
import { COACHES } from "../data/coaches.js";

const QUICK_CHIPS = [
  { label: "Debt", params: "spec=Debt" },
  { label: "Budgeting", params: "spec=Budgeting" },
  { label: "Investing", params: "spec=Investing" },
  { label: "Retirement", params: "spec=Retirement" },
  { label: "Remote", params: "type=remote" },
  { label: "In-person", params: "type=in-person" },
];

const VALUE_PROPS = [
  { icon: ShieldCheck, title: "Verified coaches", text: "Every credential is checked before a coach is listed." },
  { icon: Receipt, title: "Transparent pricing", text: "See hourly rates upfront, with no hidden fees." },
  { icon: MessageCircle, title: "Free to contact", text: "Send a message to any coach at no cost." },
];

const STEPS = [
  { title: "Search", text: "Filter by goal, price, and session type." },
  { title: "Compare", text: "Read profiles, reviews, and rates side by side." },
  { title: "Contact", text: "Message the coach you like and book a session." },
];

export default function Landing() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(() => new Set());
  const featured = COACHES.slice(0, 3);

  const toggleSave = (id) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const submitSearch = (value) => {
    navigate(value ? `/coaches?q=${encodeURIComponent(value)}` : "/coaches");
  };

  return (
    <div className="min-h-dvh pb-32">
      <header className="flex items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-2">
        <Link to="/" className="text-xl font-bold text-brand">
          CoachFinder
        </Link>
        <button
          type="button"
          aria-label="Open menu"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm active:scale-95"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </header>

      <main>
        {/* Hero */}
        <section aria-labelledby="hero-title" className="px-5 pt-4">
          <h1 id="hero-title" className="text-3xl font-semibold leading-tight text-slate-900">
            Find a financial coach who fits your goals
          </h1>
          <p className="mt-3 text-base text-slate-500">
            Get help with debt, saving, investing, and retirement from certified coaches you can trust.
          </p>

          <div className="mt-6">
            <SearchBar
              value={query}
              onChange={setQuery}
              onSubmit={submitSearch}
              placeholder="Search coaches or topics..."
            />
          </div>

          <div className="mt-4">
            <ChipRow label="Popular topics">
              {QUICK_CHIPS.map((chip) => (
                <Chip key={chip.label} onClick={() => navigate(`/coaches?${chip.params}`)}>
                  {chip.label}
                </Chip>
              ))}
            </ChipRow>
          </div>
        </section>

        {/* Value props */}
        <section aria-label="Why CoachFinder" className="mt-8 space-y-3 px-5">
          {VALUE_PROPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Icon size={22} aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">{title}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{text}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Featured coaches */}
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
                saved={saved.has(coach.id)}
                onToggleSave={toggleSave}
              />
            ))}
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-title" className="mt-10 px-5">
          <h2 id="how-title" className="mb-4 text-xl font-semibold text-slate-900">
            How it works
          </h2>
          <ol className="space-y-3">
            {STEPS.map((step, i) => (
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

        {/* Closing CTA */}
        <section aria-labelledby="cta-title" className="mt-10 px-5">
          <div className="rounded-3xl bg-brand-deep p-6 text-white shadow-lg shadow-brand-deep/30">
            <h2 id="cta-title" className="text-2xl font-semibold leading-snug">
              Ready to take control of your money?
            </h2>
            <Link
              to="/coaches"
              className="mt-5 flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-white font-semibold text-brand active:scale-95"
            >
              Browse coaches
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <BottomTabBar />
    </div>
  );
}