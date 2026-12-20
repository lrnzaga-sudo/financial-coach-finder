/* Coach applications (mock, browser-only). Saved in localStorage so admin
   decisions survive a refresh. Replace with API calls when the backend exists. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { logAdminAction } from "../services/auditLogService.js";

const MIN_REASON = 5;

const SEED = [
  {
    id: "app-1",
    status: "pending",
    submittedAt: "2026-12-14T15:20:00Z",
    name: "Ruth Delgado",
    email: "ruth.delgado@example.com",
    phone: "",
    credential: "CFP",
    credentialNumber: "CFP-0412093",
    credentialBody: "CFP Board",
    city: "Tucson",
    sessionTypes: ["remote"],
    specialties: ["Debt", "Budgeting"],
    languages: ["English", "Spanish"],
    hourlyRate: 65,
    bio: "I spent eight years as a credit counselor before becoming a certified planner. I help families build realistic budgets and pay down debt without giving up everything they enjoy.",
    photoName: "ruth-portrait.jpg",
  },
  {
    id: "app-2",
    status: "pending",
    submittedAt: "2026-12-15T09:45:00Z",
    name: "Marcus Oyelaran",
    email: "marcus.oyelaran@example.com",
    phone: "+1 555 010 2233",
    credential: "AFC",
    credentialNumber: "AFC-88120",
    credentialBody: "NFCC",
    city: "Newark",
    sessionTypes: ["remote", "in-person"],
    specialties: ["Student Loans", "Retirement"],
    languages: ["English"],
    hourlyRate: 80,
    bio: "I help recent graduates understand their student loan options and build a retirement plan from their first paycheck. Most of my clients start with a single session.",
    photoName: null,
  },
  {
    id: "app-3",
    status: "rejected",
    submittedAt: "2026-12-10T12:00:00Z",
    reviewedAt: "2026-12-11T09:00:00Z",
    reviewedBy: null,
    decisionReason: "Certificate number could not be confirmed with an issuer.",
    name: "Test Applicant",
    email: "test@example.com",
    phone: "",
    credential: "Other",
    credentialNumber: "N/A",
    credentialBody: "N/A",
    city: "Nowhere",
    sessionTypes: ["remote"],
    specialties: ["Budgeting"],
    languages: ["English"],
    hourlyRate: 20,
    bio: "This is a test submission to show how rejected applications appear in the admin view.",
    photoName: null,
  },
];

const load = () => {
  const stored = read("applications", null);
  return Array.isArray(stored) ? stored : SEED;
};

let applications = load();
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

function commit(next) {
  applications = next;
  write("applications", applications);
  emit();
}

onExternalChange((key) => {
  if (key === "applications") {
    applications = load();
    emit();
  }
});

/** A new array is created on every change, which useSyncExternalStore needs. */
export const getApplications = () => applications;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function addApplication(app) {
  commit([
    {
      submittedAt: new Date().toISOString(),
      ...app,
      id: `app-${Date.now()}`,
      status: "pending",
    },
    ...applications,
  ]);
}

/** decision: "approved" | "rejected". Rejecting needs a reason. */
export function decideApplication(id, decision, { reason = "", adminId = null } = {}) {
  if (decision !== "approved" && decision !== "rejected") throw new Error("Invalid decision.");

  const current = applications.find((a) => a.id === id);
  if (!current) throw new Error("Application not found.");
  if (current.status !== "pending") throw new Error("This application was already reviewed.");

  const note = reason.trim();
  if (decision === "rejected" && note.length < MIN_REASON) {
    throw new Error(`Add a short reason (at least ${MIN_REASON} characters).`);
  }

  const at = new Date().toISOString();
  commit(
    applications.map((a) =>
      a.id === id
        ? {
            ...a,
            status: decision,
            reviewedAt: at,
            reviewedBy: adminId,
            decisionReason: decision === "rejected" ? note : "",
          }
        : a
    )
  );
  logAdminAction({
    action: `application.${decision}`,
    targetType: "application",
    targetId: id,
    targetLabel: current.name,
    reason: decision === "rejected" ? note : "",
  });
}

/** Back to the pending queue (also unlists an approved coach). */
export function reopenApplication(id) {
  const current = applications.find((a) => a.id === id);
  if (!current || current.status === "pending") return;

  commit(
    applications.map((a) =>
      a.id === id
        ? { ...a, status: "pending", reviewedAt: null, reviewedBy: null, decisionReason: "" }
        : a
    )
  );
  logAdminAction({
    action: "application.reopened",
    targetType: "application",
    targetId: id,
    targetLabel: current.name,
  });
}