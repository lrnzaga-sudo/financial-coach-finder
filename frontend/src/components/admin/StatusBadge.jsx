const TONES = {
  pending: "bg-amber-50 text-amber-700",
  open: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  published: "bg-emerald-50 text-emerald-700",
  suspended: "bg-rose-50 text-rose-600",
  hidden: "bg-rose-50 text-rose-600",
};

export default function StatusBadge({ status }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TONES[status] ?? "bg-slate-100 text-slate-600"}`}>
      {status === "approved" ? "Live" : status}
    </span>
  );
}