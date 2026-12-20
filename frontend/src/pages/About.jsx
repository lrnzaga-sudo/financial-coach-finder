import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, MessageCircle, Receipt, Search } from "lucide-react";
import StaticPageLayout, { ContentCard } from "../components/StaticPageLayout.jsx";

const PRINCIPLES = [
  {
    icon: BadgeCheck,
    title: "Credentials checked",
    text: "Every coach application is reviewed by hand before a profile goes live.",
  },
  {
    icon: Receipt,
    title: "Rates shown upfront",
    text: "Each coach's hourly rate appears on their profile, so you know the cost before you reach out.",
  },
  {
    icon: MessageCircle,
    title: "Your email stays private",
    text: "Coaches see your message and email only when you contact them. We never publish your address.",
  },
];

export default function About() {
  return (
    <StaticPageLayout title="About">
      <section aria-labelledby="about-hero" className="pt-2">
        <h2 id="about-hero" className="text-2xl font-semibold leading-tight text-slate-900">
          Financial coaching, easier to find
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Money decisions are personal, and getting help with them shouldn't be confusing. CoachFinder
          connects people with certified financial coaches who explain options, set goals, and help
          them stick to a plan.
        </p>
      </section>

      <ContentCard title="Why we built it">
        <p className="text-sm leading-relaxed text-slate-600">
          Many people who want help with debt, saving, or retirement don't know where to start. Coaches
          are often hard to compare, and their prices and credentials are hidden behind a phone call.
          We wanted one place to search, compare, and reach out with confidence.
        </p>
      </ContentCard>

      <section aria-labelledby="principles-title" className="space-y-3">
        <h2 id="principles-title" className="font-semibold text-slate-900">How we work</h2>
        {PRINCIPLES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Icon size={22} aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-0.5 text-sm text-slate-500">{text}</p>
            </div>
          </div>
        ))}
      </section>

      <ContentCard title="What coaches do, and don't do">
        <p className="text-sm leading-relaxed text-slate-600">
          Coaches help you understand your situation, make a plan, and build habits. They are not a
          substitute for a licensed professional when you need personalized investment, legal, or tax
          advice. Read our Disclaimer for details.
        </p>
      </ContentCard>

      <section className="space-y-3 pb-2">
        <Link
          to="/coaches"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
        >
          <Search size={18} aria-hidden="true" />
          Browse coaches
        </Link>
        <Link
          to="/join"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-brand font-semibold text-brand active:scale-95"
        >
          Join as a coach
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>
    </StaticPageLayout>
  );
}