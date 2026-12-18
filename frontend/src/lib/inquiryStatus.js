/* Display metadata for inquiry statuses and timeline events. */

export const STATUS_META = {
  sent: { label: "Sent", badge: "bg-brand/10 text-brand", dot: "bg-brand" },
  replied: { label: "Replied", badge: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  closed: { label: "Resolved", badge: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
};

export const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "sent", label: "Sent" },
  { value: "replied", label: "Replied" },
  { value: "closed", label: "Resolved" },
];

export const EVENT_LABELS = {
  sent: "Message sent",
  replied: "Coach replied",
  closed: "Marked as resolved",
  reopened: "Reopened",
};
