import { api } from "./apiClient.js";

/** Public list plus rating summary. */
export const fetchReviews = (coachId, signal) => api(`/coaches/${coachId}/reviews`, { auth: false, signal });

/** Signed in: { canReview, reason, eligibleAt, review }. */
export const fetchMyReview = async (coachId, signal) => (await api(`/coaches/${coachId}/review`, { signal })).data;

export const saveReview = (coachId, { rating, body }) =>
  api(`/coaches/${coachId}/review`, { method: "PUT", body: { rating, body } });

export const removeReview = (coachId) => api(`/coaches/${coachId}/review`, { method: "DELETE" });