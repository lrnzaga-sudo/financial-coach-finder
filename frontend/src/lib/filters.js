/* Shared filter logic. URL query params are the single source of truth. */

export const PRICE_MAX = 300;
export const PRICE_STEP = 10;
export const SPECIALTIES = [
  "Debt",
  "Budgeting",
  "Investing",
  "Retirement",
  "Real Estate",
  "Small Business",
  "Student Loans",
  "Couples/Family",
];
export const LANGUAGES = ["English", "Spanish", "Tagalog", "Mandarin", "Korean", "Vietnamese", "Arabic"];

export const DEFAULT_FILTERS = {
  q: "",
  specialties: [],
  languages: [],
  sessionType: "any", // "any" | "remote" | "in-person"
  min: 0,
  max: PRICE_MAX,
  location: "",
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** URLSearchParams -> filter object */
export function parseFilters(params) {
  const list = (key) => (params.get(key) ?? "").split(",").filter(Boolean);
  const num = (key, fallback) => {
    if (!params.has(key)) return fallback;
    const n = Number(params.get(key));
    return Number.isNaN(n) ? fallback : n;
  };
  const type = params.get("type");

  return {
    q: params.get("q") ?? "",
    specialties: list("spec"),
    languages: list("lang"),
    sessionType: ["remote", "in-person"].includes(type) ? type : "any",
    min: clamp(num("min", 0), 0, PRICE_MAX),
    max: clamp(num("max", PRICE_MAX), 0, PRICE_MAX),
    location: params.get("loc") ?? "",
  };
}

/** filter object -> URLSearchParams (omits defaults so URLs stay short) */
export function toParams(f) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.specialties.length) p.set("spec", f.specialties.join(","));
  if (f.languages.length) p.set("lang", f.languages.join(","));
  if (f.sessionType !== "any") p.set("type", f.sessionType);
  if (f.min > 0) p.set("min", String(f.min));
  if (f.max < PRICE_MAX) p.set("max", String(f.max));
  if (f.location) p.set("loc", f.location);
  return p;
}

/** Count of active sheet filters, used for the badge.
 *  AND across categories, OR within a category. */
export function countActiveFilters(f) {
  return (
    f.specialties.length +
    f.languages.length +
    (f.sessionType !== "any" ? 1 : 0) +
    (f.min > 0 || f.max < PRICE_MAX ? 1 : 0) +
    (f.location ? 1 : 0)
  );
}

/** Apply every filter. Within a category: OR. Across categories: AND. */
export function filterCoaches(coaches, f) {
  const q = f.q.trim().toLowerCase();
  const loc = f.location.trim().toLowerCase();

  return coaches.filter((c) => {
    if (q) {
      const haystack = `${c.name} ${c.credentials} ${c.city} ${c.bio} ${c.specialties.join(" ")}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (f.specialties.length && !f.specialties.some((s) => c.specialties.includes(s))) return false;
    if (f.languages.length && !f.languages.some((l) => c.languages.includes(l))) return false;
    if (f.sessionType !== "any" && !c.sessionTypes.includes(f.sessionType)) return false;
    if (c.hourlyRate < f.min || c.hourlyRate > f.max) return false;

    // Location applies to in-person and "any". Remote-capable coaches still
    // pass when the type is "any", since they can serve that user anywhere.
    if (loc && f.sessionType !== "remote") {
      const inCity = c.city.toLowerCase().includes(loc);
      const remoteOk = f.sessionType === "any" && c.sessionTypes.includes("remote");
      if (!inCity && !remoteOk) return false;
    }
    return true;
  });
}