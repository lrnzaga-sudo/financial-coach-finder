import { Link } from "react-router-dom";

const CLIENT_LINKS = [
  { label: "Find a Coach", to: "/coaches" },
  { label: "About", to: "/about" },
  { label: "Blog", to: "/blog" },
  { label: "FAQ", to: "/faq" },
];

const LEGAL_LINKS = [
  { label: "Terms", to: "/legal/terms" },
  { label: "Privacy", to: "/legal/privacy" },
  { label: "Disclaimer", to: "/legal/disclaimer" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white px-5 pt-6 pb-8">
      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
          {CLIENT_LINKS.map((link) => (
            <li key={link.label}>
              <Link to={link.to} className="inline-flex min-h-[44px] items-center hover:text-slate-900">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Separate block for coaches, so clients don't confuse it with navigation */}
      <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-lavender p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">Are you a coach?</p>
          <p className="text-xs text-slate-500">Join the directory for free.</p>
        </div>
        <Link
          to="/join"
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white active:scale-95"
        >
          Become a Coach
        </Link>
      </div>

      <nav aria-label="Legal" className="mt-5">
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          {LEGAL_LINKS.map((link) => (
            <li key={link.label}>
              <Link to={link.to} className="inline-flex min-h-[44px] items-center hover:text-slate-900">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p className="mt-3 text-xs text-slate-400">
        © {new Date().getFullYear()} CoachFinder. Coaches provide education, not investment advice.
      </p>
    </footer>
  );
}