import { api } from "./apiClient.js";

export { apiEnabled } from "./apiClient.js";

export async function fetchCoach(id, { signal } = {}) {
  return (await api(`/coaches/${id}`, { auth: false, signal })).data;
}

/** Emails the coach. A signed-in client's token links the inquiry to their account history. */
export async function sendInquiry(coachId, { name, email, message }) {
  return (await api(`/coaches/${coachId}/inquiries`, { method: "POST", body: { name, email, message } })).data;
}