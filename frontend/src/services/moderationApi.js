import { api } from "./apiClient.js";

const post = (path, body = {}) => api(path, { method: "POST", body });
const message = (err) => err.fields?.reason ?? err.fields?.note ?? err.fields?.details ?? err.message;
const wrap = (promise) =>
  promise.catch((err) => {
    throw new Error(message(err));
  });

// Admin
export const resolveReport = (id, { action = "none", note = "" }) => wrap(post(`/admin/reports/${id}/resolve`, { action, note }));
export const dismissReport = (id, note = "") => wrap(post(`/admin/reports/${id}/dismiss`, { note }));
export const hideReview = (id, reason) => wrap(post(`/admin/reviews/${id}/hide`, { reason }));
export const restoreReview = (id) => wrap(post(`/admin/reviews/${id}/restore`));
export const suspendCoach = (id, reason) => wrap(post(`/admin/coaches/${id}/suspend`, { reason }));
export const reinstateCoach = (id) => wrap(post(`/admin/coaches/${id}/reinstate`));

// Signed-in clients
export const reportReview = (reviewId, { reason, details }) => wrap(post(`/reviews/${reviewId}/reports`, { reason, details }));
export const reportCoach = (coachId, { reason, details }) => wrap(post(`/coaches/${coachId}/reports`, { reason, details }));