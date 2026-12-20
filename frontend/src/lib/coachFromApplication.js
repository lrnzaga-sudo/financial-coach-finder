import { CREDENTIAL_TYPES, normalizeType } from "../services/credentialsService.js";
import { initials } from "./format.js";

const esc = (s) => s.replace(/[&<>"']/g, "");

/** Initials avatar as a data URI, since photo upload isn't built yet. */
const avatarFor = (name) => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150">` +
    `<rect width="150" height="150" fill="#5B3FE0"/>` +
    `<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter,system-ui,sans-serif" ` +
    `font-size="56" font-weight="600" fill="#fff">${esc(initials(name))}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

/** Same "CODE, Full name" format the static coaches use (CoachProfile splits on ", "). */
function credentialLine(app) {
  const code = normalizeType(app.credential);
  const def = CREDENTIAL_TYPES.find((t) => t.code === code);
  if (!def || code === "OTHER") {
    const body = (app.credentialBody || "").trim();
    return body ? `Other certification, ${body}` : "Other certification";
  }
  return `${def.code}, ${def.name}`;
}

/** Public fields only. Never copy email, phone, certificate number or photo file name. */
export function coachFromApplication(app) {
  return {
    id: app.id,
    applicationId: app.id,
    name: app.name.trim(),
    photo: avatarFor(app.name),
    credentials: credentialLine(app),
    specialties: app.specialties,
    hourlyRate: app.hourlyRate,
    languages: app.languages,
    sessionTypes: app.sessionTypes,
    city: app.city.trim(),
    rating: 0,
    reviewCount: 0,
    replyTime: null,
    bio: app.bio,
  };
}