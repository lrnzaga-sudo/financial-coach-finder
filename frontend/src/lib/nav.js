/** Only allow in-app paths as a post-login destination (blocks open redirects). */
export const safeNext = (value, fallback = "/profile") =>
  typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback;

export const loginPath = (next) => `/login?next=${encodeURIComponent(next)}`;
export const signupPath = (next) => `/signup?next=${encodeURIComponent(next)}`;
