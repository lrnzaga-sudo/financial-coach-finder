const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export async function fetchCoach(id, { signal } = {}) {
  if (!BASE) throw new Error("VITE_API_URL is not set.");

  const res = await fetch(`${BASE}/coaches/${id}`, { headers: { Accept: "application/json" }, signal });
  if (!res.ok) throw Object.assign(new Error("Coach request failed."), { status: res.status });

  return (await res.json()).data;
}
