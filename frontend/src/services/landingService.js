/* Landing page API client. The response shape is documented in backend/config/landing.php. */

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export async function fetchLanding({ signal } = {}) {
  if (!BASE) throw new Error("VITE_API_URL is not set.");

  const res = await fetch(`${BASE}/landing`, { headers: { Accept: "application/json" }, signal });
  if (!res.ok) throw new Error(`Landing request failed (${res.status}).`);

  const body = await res.json();
  if (!body?.data?.hero) throw new Error("Unexpected landing response.");
  return body.data;
}