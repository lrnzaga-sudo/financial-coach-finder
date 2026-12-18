import { Link } from "react-router-dom";
import { Wallet, Twitter, Linkedin, Instagram, Github, ArrowRight } from "lucide-react";

const QUICK_LINKS = [
  { label: "Find a Coach", to: "/coaches" },
  { label: "About us", to: "/about" },
  { label: "Blog", to: "/blog" },
  { label: "FAQ", to: "/faq" },
];

const RESOURCE_LINKS = [
  { label: "Terms of Service", to: "/legal/terms" },
  { label: "Privacy Policy", to: "/legal/privacy" },
  { label: "Disclaimer", to: "/legal/disclaimer" },
];

/* Replace each href with your real social profile URL. */
const SOCIALS = [
  { label: "Twitter", icon: Twitter, href: "https://twitter.com/" },
  { label: "LinkedIn", icon: Linkedin, href: "https://www.linkedin.com/" },
  { label: "Instagram", icon: Instagram, href: "https://www.instagram.com/" },
  { label: "GitHub", icon: Github, href: "https://github.com/" },
];

/** Dark footer used on static pages (About, FAQ, Blog, Legal). */
export default function StaticFooter() {
  return (
    <footer className="mt-12 bg-[#050B18] px-6 pt-10 pb-[calc(env(safe-area-inset-bottom)+32px)] text-slate-300">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
          <Wallet size={20} aria-hidden="true" />
        </span>
        <span className="text-xl font-semibold text-white">CoachFinder</span>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-slate-400">
        Our mission is to make financial coaching accessible, clear, and trustworthy, helping people reach
        their money goals with certified support.
      </p>

      {/* Social */}
      <section aria-labelledby="footer-follow" className="mt-8">
        <h2 id="footer-follow" className="font-semibold text-white">
          Follow us
        </h2>
        <ul className="mt-4 flex gap-3">
          {SOCIALS.map(({ label, icon: Icon, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`CoachFinder on ${label}`}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-800 text-white transition hover:bg-slate-700 active:scale-95"
              >
                <Icon size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Quick links */}
      <nav aria-labelledby="footer-quick" className="mt-8">
        <h2 id="footer-quick" className="font-semibold text-white">
          Quick links
        </h2>
        <ul className="mt-2">
          {QUICK_LINKS.map((link) => (
            <li key={link.label}>
              <Link
                to={link.to}
                className="flex min-h-[44px] items-center text-sm text-slate-300 transition hover:text-white"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Resources */}
      <nav aria-labelledby="footer-resources" className="mt-6">
        <h2 id="footer-resources" className="font-semibold text-white">
          Resources
        </h2>
        <ul className="mt-2">
          {RESOURCE_LINKS.map((link) => (
            <li key={link.label}>
              <Link
                to={link.to}
                className="flex min-h-[44px] items-center text-sm text-slate-300 transition hover:text-white"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Coach block, kept separate from client links */}
      <div className="mt-8 flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <p className="text-sm font-semibold text-white">Are you a coach?</p>
          <p className="text-xs text-slate-400">List your profile for free.</p>
        </div>
        <Link
          to="/join"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-slate-900 active:scale-95"
        >
          Become a Coach
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {/* Bottom bar */}
      <div className="mt-8 border-t border-slate-800 pt-6">
        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} CoachFinder. All rights reserved.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Coaches provide education, not regulated investment advice.
        </p>
      </div>
    </footer>
  );
}