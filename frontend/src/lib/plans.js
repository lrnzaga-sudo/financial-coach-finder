import { formatMoney } from "./policy.js";

export const TIERS = ["free", "pro", "featured"];
export const INTERVALS = ["month", "year"];

export const PLANS = {
  free: {
    key: "free",
    name: "Free",
    blurb: "Get listed and start taking bookings.",
    price: { month: 0, year: 0 },
    features: ["Public profile and directory listing", "Online booking and messaging", "7-day analytics summary"],
  },
  pro: {
    key: "pro",
    name: "Pro",
    blurb: "Understand what brings you clients.",
    price: { month: 19, year: 190 },
    features: [
      "Everything in Free",
      "Full analytics for 7, 30 and 90 days",
      "Conversion funnel and booked value",
      "Trends against the previous period",
    ],
  },
  featured: {
    key: "featured",
    name: "Featured",
    blurb: "Get seen first.",
    price: { month: 49, year: 490 },
    features: [
      "Everything in Pro",
      "Featured badge on your card and profile",
      "Priority placement in the directory",
      "Featured spot on the homepage",
    ],
  },
};

export const tierRank = (tier) => TIERS.indexOf(tier);
export const planPrice = (tier, interval) => PLANS[tier].price[interval];
export const priceLabel = (tier, interval) =>
  planPrice(tier, interval) === 0 ? "Free" : `${formatMoney(planPrice(tier, interval))}/${interval === "year" ? "yr" : "mo"}`;

/** What a tier unlocks. The backend must enforce the same rules on every request. */
export function entitlements(tier) {
  const full = tierRank(tier) >= tierRank("pro");
  return { featuredListing: tier === "featured", fullAnalytics: full, analyticsDays: full ? 90 : 7 };
}