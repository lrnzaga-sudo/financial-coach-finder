/* Reviews data layer (mock, browser-only). Mirrors a future backend:
   the server must re-check eligibility against real inquiry/session records. */

const KEY = "coachfinder.reviews";
export const REVIEW_MIN = 10;
export const REVIEW_MAX = 1000;

const listeners = new Set();
let cache = null;

function read() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? JSON.parse(raw) : { reviews: [] };
  } catch {
    cache = { reviews: [] };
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

/** "Jordan Reyes" -> "Jordan R." (keeps clients semi-anonymous). */
const publicName = (name = "") => {
  const [first, ...rest] = name.trim().split(/\s+/);
  if (!first) return "Client";
  return rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;
};

const fail = (message, field) => Object.assign(new Error(message), { field });

/** Creates or updates the user's single review for a coach. */
export function submitReview({ coachId, user, verifiedBy, rating, text }) {
  if (!user) throw fail("Log in to leave a review.");
  if (!verifiedBy) throw fail("Only clients who have been in contact with this coach can review.");

  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw fail("Choose a rating from 1 to 5.", "rating");
  const body = (text || "").trim();
  if (body.length < REVIEW_MIN) throw fail(`Write at least ${REVIEW_MIN} characters.`, "text");
  if (body.length > REVIEW_MAX) throw fail(`Keep your review under ${REVIEW_MAX} characters.`, "text");

  const state = read();
  const now = new Date().toISOString();
  const existing = state.reviews.find((r) => r.coachId === coachId && r.userId === user.id);

  if (existing) {
    write({
      reviews: state.reviews.map((r) =>
        r.id === existing.id ? { ...r, rating: stars, text: body, updatedAt: now } : r
      ),
    });
    return;
  }
  write({
    reviews: [
      {
        id: `rev-${Date.now()}`,
        coachId,
        userId: user.id,
        authorName: publicName(user.name),
        rating: stars,
        text: body,
        verifiedBy,
        createdAt: now,
        updatedAt: now,
      },
      ...state.reviews,
    ],
  });
}

export function deleteReview(id, userId) {
  const state = read();
  write({ reviews: state.reviews.filter((r) => !(r.id === id && r.userId === userId)) });
}