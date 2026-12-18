/* In-memory store for coach applications.
   Replace with API calls when the backend exists. */

let applications = [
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

const listeners = new Set();

const emit = () => listeners.forEach((fn) => fn());

/** Returns the current array. A new array is created on every change,
 *  which is what useSyncExternalStore needs to detect updates. */
export const getApplications = () => applications;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function addApplication(app) {
  applications = [
    { ...app, id: `app-${Date.now()}`, status: "pending" },
    ...applications,
  ];
  emit();
}

export function setApplicationStatus(id, status) {
  applications = applications.map((a) => (a.id === id ? { ...a, status } : a));
  emit();
}