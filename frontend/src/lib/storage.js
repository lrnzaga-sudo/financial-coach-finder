/* Thin localStorage wrapper. Every call is guarded, because storage can be
   unavailable (private mode, quota exceeded, server rendering). */

const PREFIX = "coachfinder.";

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Calls fn(key) when another browser tab changes one of our keys. */
export function onExternalChange(fn) {
  if (typeof window === "undefined") return;
  window.addEventListener("storage", (e) => {
    if (e.key && e.key.startsWith(PREFIX)) fn(e.key.slice(PREFIX.length));
  });
}
