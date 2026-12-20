import { useMemo, useSyncExternalStore } from "react";
import * as svc from "../services/reviewsService.js";
import { useAuth } from "./useAuth.js";
import { useInquiries } from "./useInquiries.js";

/** A coach has made contact once an inquiry's history records a reply. */
const hasCoachReplied = (inquiry) => inquiry.history?.some((h) => h.event === "replied");

export function useCoachReviews(coachId) {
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