/* Credential verification data layer (mock, browser-only).
   The server must enforce who may submit, review, and read certificate numbers. */

import { COACHES } from "../data/coaches.js";
import { logAdminAction } from "./auditLogService.js";

const KEY = "coachfinder.credentials";
const listeners = new Set();
let cache = null;

/** Shared with JoinAsCoach. "OTHER" is shown as "Other" in that form. */
export const CREDENTIAL_TYPES = [
  { code: "CFP", name: "Certified Financial Planner", issuer: "CFP Board" },
  { code: "CFA", name: "Chartered Financial Analyst", issuer: "CFA Institute" },
  { code: "AFC", name: "Accredited Financial Counselor", issuer: "AFCPE" },
  { code: "CRPC", name: "Chartered Retirement Planning Counselor", issuer: "College for Financial Planning" },
  { code: "CDFA", name: "Certified Divorce Financial Analyst", issuer: "Institute for Divorce Financial Analysts" },
  { code: "EA", name: "Enrolled Agent", issuer: "Internal Revenue Service" },
  { code: "OTHER", name: "Other certification", issuer: "Issuing body" },
];

export const normalizeType = (v) => (v === "Other" ? "OTHER" : v);

/** The coach the demo dashboard acts as. Swap for the signed-in coach's id with a backend. */
export const DEMO_COACH_ID = COACHES[0]?.id;

const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString();

function seed() {
  const other = COACHES[1];
  return {
    items: other
      ? [
          {
            id: "cred-seed-1",
            coachId: other.id,
            coachName: other.name,
            type: "AFC",
            label: "AFC",
            number: "AFC-2024-0412",
            link: "",
            status: "pending",
            submittedAt: daysAgo(1),
          },
        ]
      : [],
  };
}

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
    /* storage blocked: keep in-memory state */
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

export const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getSnapshot = read;

const fail = (message, field) => Object.assign(new Error(message), { field });

/* ---------- coach actions ---------- */

export function submitCredential({ coachId, coachName, type, otherName, number, link }) {
  const def = CREDENTIAL_TYPES.find((t) => t.code === type);
  if (!def) throw fail("Choose a credential type.", "type");

  let label = def.code;
  if (type === "OTHER") {
    const custom = (otherName || "").trim();
    if (custom.length < 3 || custom.length > 40)
      throw fail("Enter the certification name (3-40 characters).", "otherName");
    label = custom;
  }

  const num = (number || "").trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9\- /]{2,39}$/.test(num))
    throw fail("Enter a valid certificate or ID number (3-40 characters).", "number");

  const url = (link || "").trim();
  if (url) {
    let ok = false;
    try {
      ok = new URL(url).protocol === "https:";
    } catch {
      ok = false;
    }
    if (!ok) throw fail("Use a full https:// link.", "link");
  }

  const state = read();
  const duplicate = state.items.find(
    (c) =>
      String(c.coachId) === String(coachId) &&
      c.label.toLowerCase() === label.toLowerCase() &&
      c.status !== "rejected"
  );
  if (duplicate) throw fail(`You already submitted ${label}.`, "type");

  write({
    items: [
      {
        id: `cred-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
        coachId,
        coachName: coachName || "Coach",
        type,
        label,
        number: num,
        link: url,
        status: "pending",
        submittedAt: new Date().toISOString(),
      },
      ...state.items,
    ],
  });
}

/** Coaches can only remove their own credentials. */
export function removeCredential(id, coachId) {
  const state = read();
  write({
    items: state.items.filter((c) => !(c.id === id && String(c.coachId) === String(coachId))),
  });
}

/* ---------- admin actions ---------- */

function checkDecision(decision, reason) {
  if (decision !== "verified" && decision !== "rejected") throw new Error("Invalid decision.");
  const note = (reason || "").trim();
  if (decision === "rejected" && note.length < 5) throw new Error("Add a short reason (at least 5 characters).");
  return decision === "rejected" ? note : "";
}

/** decision: "verified" | "rejected". Rejecting (or revoking) needs a reason. */
export function reviewCredential(id, decision, reason = "") {
  const note = checkDecision(decision, reason);
  const now = new Date().toISOString();
  const state = read();
  const item = state.items.find((c) => c.id === id);
  if (!item) return;

  write({
    items: state.items.map((c) =>
      c.id === id ? { ...c, status: decision, reviewedAt: now, reason: note } : c
    ),
  });
  logAdminAction({
    action: `credential.${decision}`,
    targetType: "credential",
    targetId: id,
    targetLabel: `${item.coachName} · ${item.label}`,
    reason: note,
  });
}

/** Decide on the credential inside a coach application (creates the record on first decision). */
export function reviewApplicationCredential(app, decision, reason = "") {
  const note = checkDecision(decision, reason);
  const now = new Date().toISOString();
  const state = read();
  const shortLabel = app.credential === "Other" ? app.credentialBody || "Other" : app.credential;
  const log = () =>
    logAdminAction({
      action: `credential.${decision}`,
      targetType: "credential",
      targetId: `cred-app-${app.id}`,
      targetLabel: `${app.name} · ${shortLabel}`,
      reason: note,
    });

  const existing = state.items.find((c) => c.applicationId === app.id);
  if (existing) {
    write({
      items: state.items.map((c) =>
        c.applicationId === app.id ? { ...c, status: decision, reviewedAt: now, reason: note } : c
      ),
    });
    log();
    return;
  }

  const def = CREDENTIAL_TYPES.find((t) => t.code === normalizeType(app.credential));
  const type = def ? def.code : "OTHER";
  write({
    items: [
      {
        id: `cred-app-${app.id}`,
        applicationId: app.id,
        coachId: app.id, // an approved application is published under the same id
        coachName: app.name,
        type,
        label: type === "OTHER" ? app.credentialBody || "Other certification" : type,
        number: app.credentialNumber,
        link: "",
        status: decision,
        submittedAt: app.submittedAt || now,
        reviewedAt: now,
        reason: note,
      },
      ...state.items,
    ],
  });
  log();
}

/** Back to "Not checked". */
export function clearApplicationCredential(applicationId) {
  const state = read();
  const item = state.items.find((c) => c.applicationId === applicationId);
  write({ items: state.items.filter((c) => c.applicationId !== applicationId) });
  if (item) {
    logAdminAction({
      action: "credential.cleared",
      targetType: "credential",
      targetId: item.id,
      targetLabel: `${item.coachName} · ${item.label}`,
    });
  }
}