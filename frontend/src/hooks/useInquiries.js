import { useSyncExternalStore } from "react";
import * as inquiries from "../services/inquiriesService.js";

export function useInquiries() {
  const snap = useSyncExternalStore(inquiries.subscribe, inquiries.getSnapshot, inquiries.getSnapshot);
  return {
    items: snap.items, // newest first
    create: inquiries.createInquiry,
    close: inquiries.closeInquiry,
    reopen: inquiries.reopenInquiry,
    markReplied: inquiries.markReplied,
    remove: inquiries.deleteInquiry,
  };
}
