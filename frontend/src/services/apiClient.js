/* One place for API access. Set VITE_API_URL (for example http://localhost:8000/api/v1) to turn it on.
   The token is kept in localStorage for now; move it to an httpOnly cookie before launch. */

import { read, write } from "../lib/storage.js";

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export const apiEnabled = Boolean(BASE);
export const getToken = () => read("token", null);
export const setToken = (token) => write("token", token);
export const isRemoteId = (id) => /^\d+$/.test(String(id));

export async function api(path, { method = "GET", body, auth = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined, signal });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    // Backend not running, wrong VITE_API_URL, or the browser blocked it (CORS).
    throw Object.assign(new Error(`Can't reach the server at ${BASE}. Check that the backend is running and VITE_API_URL is correct.`), { status: 0 });
  }
  const payload = await res.json().catch(() => ({}));
  if (res.ok) return payload;

  const fields = {};
  Object.entries(payload.errors ?? {}).forEach(([key, messages]) => {
    fields[key.split(".")[0]] ??= messages[0];
  });
  throw Object.assign(new Error(payload.message ?? "Request failed."), { status: res.status, fields });
}