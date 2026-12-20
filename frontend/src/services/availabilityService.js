/* Coach availability (mock, browser-only). Weekly hours are stored in the coach's
   own time zone. Replace with API calls when the backend exists. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { COACHES } from "../data/coaches.js";
import { validateRules, defaultWeekly } from "../lib/availability.js";
import { POLICY_DEFAULT } from "../lib/policy.js";

const load = () => {
  const stored = read("availability", {});
  return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
};

let rulesByCoach = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

onExternalChange((key) => {
  if (key === "availability") {
    rulesByCoach = load();
    emit();
  }
});

/** Demo hours for the seeded coaches, so booking can be tried without setup. */
const DEMO_RULES = {
  enabled: true,
  timezone: "America/New_York",
  durationMin: 60,
  noticeHours: 12,
  horizonDays: 21,
  weekly: defaultWeekly(),
  blockedDates: [],
  policy: POLICY_DEFAULT,
};

export const getRulesMap = () => rulesByCoach;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Saved rules, else demo rules for seeded coaches, else null (no online booking). */
export function resolveRules(map, coachId) {
  const stored = map[String(coachId)];
  if (stored) return stored;
  return COACHES.some((c) => String(c.id) === String(coachId)) ? DEMO_RULES : null;
}

export function saveRules(coachId, rules) {
  const clean = validateRules(rules);
  rulesByCoach = { ...rulesByCoach, [String(coachId)]: clean };
  write("availability", rulesByCoach);
  emit();
}