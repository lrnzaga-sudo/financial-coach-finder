/* Coach dashboard data layer (mock, browser-only).
   Mirrors the shape a backend would expose so the page needs no changes later. */

const KEY = "coachfinder.coachDashboard";
const listeners = new Set();
let cache = null;

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const seed = () => ({
  session: null,
  profile: {
    name: "Alex Morgan",
    headline: "Debt-free planning for young families",
    bio: "Certified financial coach helping people build budgets, pay down debt, and save with confidence.",
    specialties: "Budgeting, Debt payoff, Saving",
    location: "Manila, Philippines",
    hourlyRate: 40,
    acceptingClients: true,
  },
  leads: [
    {
      id: "lead-1",
      clientName: "Jordan Reyes",
      topic: "Debt payoff plan",
      message: "Hi! I have about $8,000 in credit card debt and want a plan to clear it within two years. Do you offer a starter package?",
      receivedAt: hoursAgo(3),
      status: "new",
      read: false,
      replies: [],
    },
    {
      id: "lead-2",
      clientName: "Mia Santos",
      topic: "First-time budgeting",
      message: "I just started my first job and have no idea how to budget. Could we schedule an intro call this week?",
      receivedAt: hoursAgo(26),
      status: "new",
      read: false,
      replies: [],
    },
    {
      id: "lead-3",
      clientName: "Carlos Dela Cruz",
      topic: "Saving for a home",
      message: "We're hoping to buy a home in 3 years. What would a savings roadmap look like?",
      receivedAt: hoursAgo(80),
      status: "replied",
      read: true,
      replies: [
        {
          id: "r-1",
          text: "Thanks for reaching out, Carlos! I'd start with your target down payment and timeline. Are you free for a 20-minute call?",
          at: hoursAgo(70),
        },
      ],
    },
  ],
});

function read() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? JSON.parse(raw) : seed();
  } catch {
    cache = seed();
  }
  return cache;
}

function write(next) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: keep in-memory state */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cache = null;
      listeners.forEach((l) => l());
    }
  });
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = read;

/* ---------- session (dev-only, not secure) ---------- */

export function signIn(email) {
  write({ ...read(), session: { email: email.trim().toLowerCase() } });
}

export function signOut() {
  write({ ...read(), session: null });
}

/* ---------- profile ---------- */

export function updateProfile(patch) {
  const name = (patch.name || "").trim();
  const rate = Number(patch.hourlyRate);
  if (!name) throw Object.assign(new Error("Please enter your name."), { field: "name" });
  if ((patch.headline || "").length > 80)
    throw Object.assign(new Error("Keep your headline under 80 characters."), { field: "headline" });
  if (!(patch.bio || "").trim())
    throw Object.assign(new Error("Add a short bio."), { field: "bio" });
  if (!Number.isFinite(rate) || rate <= 0)
    throw Object.assign(new Error("Enter a rate greater than 0."), { field: "hourlyRate" });

  const state = read();
  write({
    ...state,
    profile: {
      ...state.profile,
      ...patch,
      name,
      headline: (patch.headline || "").trim(),
      bio: patch.bio.trim(),
      location: (patch.location || "").trim(),
      specialties: (patch.specialties || "").trim(),
      hourlyRate: rate,
    },
  });
}

export function setAcceptingClients(value) {
  const state = read();
  write({ ...state, profile: { ...state.profile, acceptingClients: Boolean(value) } });
}

/* ---------- leads ---------- */

const mapLead = (id, fn) => {
  const state = read();
  write({ ...state, leads: state.leads.map((l) => (l.id === id ? fn(l) : l)) });
};

export function markRead(id) {
  const lead = read().leads.find((l) => l.id === id);
  if (!lead || lead.read) return;
  mapLead(id, (l) => ({ ...l, read: true }));
}

export function sendReply(id, text) {
  const body = text.trim();
  if (!body) throw new Error("Write a reply before sending.");
  if (body.length > 2000) throw new Error("Replies are limited to 2000 characters.");
  mapLead(id, (l) => ({
    ...l,
    read: true,
    status: l.status === "resolved" ? "resolved" : "replied",
    replies: [...l.replies, { id: `r-${Date.now()}`, text: body, at: new Date().toISOString() }],
  }));
}

export function resolveLead(id) {
  mapLead(id, (l) => ({ ...l, status: "resolved", read: true }));
}

export function reopenLead(id) {
  mapLead(id, (l) => ({ ...l, status: l.replies.length ? "replied" : "new" }));
}