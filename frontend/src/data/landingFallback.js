/* Shown while the API loads, and if it can't be reached, so the page is never empty.
   Keep this copy in step with backend/config/landing.php. */

export const LANDING_FALLBACK = {
  hero: {
    headline: "Find a financial coach who fits your goals",
    subheadline:
      "Compare certified coaches by price, specialty and availability, then message them or book a session in minutes.",
    searchPlaceholder: "Search coaches or topics...",
    trustLine: "Free to search, save and contact. You only pay the coach you book.",
  },
  valueProps: [
    {
      key: "reviewed",
      icon: "ShieldCheck",
      title: "Reviewed before listing",
      text: "Every coach application is checked by hand. Verified credentials get a badge on the profile.",
    },
    {
      key: "pricing",
      icon: "Receipt",
      title: "Prices upfront",
      text: "See each coach's hourly rate before you get in touch. No hidden fees.",
    },
    {
      key: "free-contact",
      icon: "MessageCircle",
      title: "Free to contact",
      text: "Search, save and message coaches at no cost. You only pay for sessions you book.",
    },
    {
      key: "booking",
      icon: "CalendarClock",
      title: "Book in minutes",
      text: "Pick an open time shown in your own time zone, and get a reminder before your session.",
    },
  ],
  stats: null,
  steps: [
    { title: "Search", text: "Filter by goal, price and session type." },
    { title: "Compare", text: "Read profiles, reviews and rates side by side." },
    { title: "Book", text: "Message the coach you like, or book a session online." },
  ],
  topics: [
    { label: "Debt", params: "spec=Debt" },
    { label: "Budgeting", params: "spec=Budgeting" },
    { label: "Investing", params: "spec=Investing" },
    { label: "Retirement", params: "spec=Retirement" },
    { label: "Remote", params: "type=remote" },
    { label: "In-person", params: "type=in-person" },
  ],
  featuredCoaches: [],
  closingCta: { title: "Ready to take control of your money?", label: "Browse coaches", href: "/coaches" },
  disclaimer: "Coaches provide education and general guidance, not licensed investment, tax or legal advice.",
};