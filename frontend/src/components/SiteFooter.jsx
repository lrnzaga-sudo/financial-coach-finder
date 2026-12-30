import { Link } from "react-router-dom";
import { ArrowRight, Github, Instagram, Linkedin, Twitter, Wallet } from "lucide-react";

const LINK_GROUPS = [
  {
    title: "Quick links",
    links: [
      { label: "Find a Coach", to: "/coaches" },
      { label: "About us", to: "/about" },
      { label: "Blog", to: "/blog" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Terms of Service", to: "/legal/terms" },
      { label: "Privacy Policy", to: "/legal/privacy" },
      { label: "Disclaimer", to: "/legal/disclaimer" },
    ],
  },
];

/* Replace each href with your real social profile URL. */
const SOCIALS = [
  { label: "Twitter", icon: Twitter, href: "https://twitter.com/" },
  { label: "LinkedIn", icon: Linkedin, href: "https://www.linkedin.com/" },
  { label: "Instagram", icon: Instagram, href: "https://www.instagram.com/" },
  { label: "GitHub", icon: Github, href: "https://github.com/" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-10 rounded-t-[2rem] bg-brand-deep px-6 pt-8 pb-[calc(env(safe-area-inset-bottom)+112px)] text-white">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand">
          <Wallet size={20} aria-hidden="true" />
        </span>
        <span className="text-xl font-semibold">CoachFinder</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-white/75">
        Our mission is to make financial coaching accessible, clear, and trustworthy, helping people reach their money goals.
      </p>

      <ul className="mt-5 flex gap-3">
        {SOCIALS.map(({ label, icon: Icon, href }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`CoachFinder on ${label}`}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-95"
            >
              <Icon size={18} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>

      <div className="mt-7 grid grid-cols-2 gap-4">
        {LINK_GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="font-semibold">{title}</h2>
            <ul className="mt-1">
              {links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="flex min-h-[44px] items-center text-sm text-white/75 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
        <div>
          <p className="text-sm font-semibold">Are you a coach?</p>
          <p className="text-xs text-white/70">List your profile for free.</p>
        </div>
        <Link to="/join" className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-white px-4 text-sm font-semibold text-brand active:scale-95">
          Become a Coach
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-7 border-t border-white/15 pt-5 text-xs text-white/65">
        <p>© {new Date().getFullYear()} CoachFinder. All rights reserved.</p>
        <p className="mt-1">Coaches provide education, not investment advice.</p>
      </div>
    </footer>
  );
}