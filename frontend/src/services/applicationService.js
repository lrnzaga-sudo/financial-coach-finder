const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export const applicationApiEnabled = Boolean(BASE);

/** Sends the onboarding form as multipart so the optional photo is uploaded with it. */
export async function submitApplication(form) {
  const body = new FormData();
  const { photo, sessionTypes, specialties, languages, ...rest } = form;

  Object.entries(rest).forEach(([key, value]) => {
    if (["agree", "photoName"].includes(key) || value === "" || value == null) return;
    body.append(key, typeof value === "string" ? value.trim() : value);
  });
  sessionTypes.forEach((v) => body.append("sessionTypes[]", v));
  specialties.forEach((v) => body.append("specialties[]", v));
  languages.forEach((v) => body.append("languages[]", v));
  if (photo) body.append("photo", photo);

  const res = await fetch(`${BASE}/applications`, { method: "POST", headers: { Accept: "application/json" }, body });
  if (res.ok) return (await res.json()).data;

  const payload = await res.json().catch(() => ({}));
  const fields = {};
  Object.entries(payload.errors ?? {}).forEach(([key, messages]) => {
    const field = key.split(".")[0];
    fields[field] ??= messages[0];
  });
  throw Object.assign(new Error(payload.message ?? "Request failed."), { status: res.status, fields });
}