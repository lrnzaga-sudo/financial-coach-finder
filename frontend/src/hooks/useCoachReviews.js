import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as svc from "../services/reviewsService.js";
import * as reviewsApi from "../services/reviewsApi.js";
import { apiEnabled, isRemoteId } from "../services/apiClient.js";
import { useAuth } from "./useAuth.js";
import { useInquiries } from "./useInquiries.js";

/** A coach has made contact once an inquiry's history records a reply. */
const hasCoachReplied = (inquiry) => inquiry.history?.some((h) => h.event === "replied");

/** Browser-only reviews: used without an API, and for local coaches (approved applications). */
function useCoachReviewsLocal(coachId) {
  const state = useSyncExternalStore(svc.subscribe, svc.getSnapshot, svc.getSnapshot);
  const { user } = useAuth();
  const { items: inquiries } = useInquiries(); // already scoped to the signed-in owner

  return useMemo(() => {
    const id = String(coachId);
    const reviews = state.reviews
      .filter((r) => String(r.coachId) === id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const count = reviews.length;
    const average = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
    const distribution = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: reviews.filter((r) => r.rating === stars).length,
    }));
    const myReview = user ? reviews.find((r) => r.userId === user.id) : undefined;

    const mine = user ? inquiries.filter((i) => String(i.coachId) === id) : [];
    const verifying = mine.find(hasCoachReplied);

    let eligibility = "ok";
    if (!user) eligibility = "signed-out";
    else if (!mine.length) eligibility = "no-contact";
    else if (!verifying) eligibility = "awaiting-reply";

    return {
      reviews,
      count,
      average,
      distribution,
      myReview,
      eligibility,
      canReview: eligibility === "ok",
      submit: ({ rating, text }) =>
        svc.submitReview({ coachId: id, user, verifiedBy: verifying?.id, rating, text }),
      remove: (reviewId) => user && svc.deleteReview(reviewId, user.id),
    };
  }, [state, user, inquiries, coachId]);
}

const fieldError = (err) => {
  const [field, message] = Object.entries(err.fields ?? {})[0] ?? [];
  return Object.assign(new Error(message ?? err.message), { field: field === "body" ? "text" : field });
};

/** Reviews from the backend. The server decides who may review; the UI only mirrors its answer. */
function useCoachReviewsApi(coachId) {
  const { user } = useAuth();
  const remote = apiEnabled && isRemoteId(coachId);
  const [state, setState] = useState({ list: null, mine: null });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    if (!remote) return undefined;
    const controller = new AbortController();
    Promise.all([
      reviewsApi.fetchReviews(coachId, controller.signal),
      user ? reviewsApi.fetchMyReview(coachId, controller.signal) : null,
    ])
      .then(([list, mine]) => setState({ list, mine }))
      .catch(() => {});
    return () => controller.abort();
  }, [remote, coachId, user?.id, version]);

  return useMemo(() => {
    const { list, mine } = state;
    const summary = list?.summary;
    const toReview = (r) => ({ id: r.id, coachId, authorName: r.author, rating: r.rating, text: r.body ?? "", createdAt: r.createdAt, updatedAt: r.updatedAt });

    let eligibility = "ok";
    if (!user) eligibility = "signed-out";
    else if (mine && !mine.canReview) eligibility = mine.reason === "too_soon" ? "too-soon" : "no-contact";
    else if (!mine) eligibility = "no-contact";

    return {
      reviews: (list?.data ?? []).map(toReview),
      count: summary?.count ?? 0,
      average: summary?.average ?? 0,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: summary?.distribution?.[stars] ?? 0 })),
      myReview: mine?.review ? { ...toReview(mine.review), userId: user?.id } : undefined,
      eligibility,
      canReview: eligibility === "ok",
      submit: async ({ rating, text }) => {
        const stars = Number(rating);
        if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw Object.assign(new Error("Choose a rating from 1 to 5."), { field: "rating" });
        const body = (text || "").trim();
        if (body.length < svc.REVIEW_MIN) throw Object.assign(new Error(`Write at least ${svc.REVIEW_MIN} characters.`), { field: "text" });
        try {
          await reviewsApi.saveReview(coachId, { rating: stars, body });
        } catch (err) {
          throw fieldError(err);
        }
        reload();
      },
      remove: async () => {
        await reviewsApi.removeReview(coachId).catch(() => {});
        reload();
      },
    };
  }, [state, user, coachId, reload]);
}

export function useCoachReviews(coachId) {
  const local = useCoachReviewsLocal(coachId);
  const remote = useCoachReviewsApi(coachId);
  return apiEnabled && isRemoteId(coachId) ? remote : local;
}