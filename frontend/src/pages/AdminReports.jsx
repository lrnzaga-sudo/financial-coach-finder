import { useState } from "react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import StatusChips from "../components/admin/StatusChips.jsx";
import ModerationCard from "../components/admin/ModerationCard.jsx";
import { useAdminList } from "../hooks/useAdminApi.js";
import { dismissReport, resolveReport } from "../services/moderationApi.js";
import { formatDateTime } from "../lib/format.js";
import EmptyState from "../components/EmptyState.jsx";

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "resolved", label: "Resolved" },
  { key: "dismissed", label: "Dismissed" },
  { key: "all", label: "All" },
];

export default function AdminReports() {
  const [filter, setFilter] = useState("open");
  const { items, counts, loading, error, reload } = useAdminList("/admin/reports", filter);

  const done = (fn) => async (text) => {
    await fn(text);
    reload();
  };

  const actionsFor = (r) =>
    r.status !== "open"
      ? []
      : [
          { label: "Dismiss", askNote: true, run: done((note) => dismissReport(r.id, note)) },
          { label: "Resolve", tone: "primary", askNote: true, run: done((note) => resolveReport(r.id, { note })) },
          ...(r.review?.status === "published"
            ? [{ label: "Hide review", tone: "danger", needsReason: true, run: done((note) => resolveReport(r.id, { action: "hide_review", note })) }]
            : []),
          ...(r.coach.status === "approved"
            ? [{ label: "Suspend coach", tone: "danger", needsReason: true, run: done((note) => resolveReport(r.id, { action: "suspend_coach", note })) }]
            : []),
        ];

  return (
    <AdminLayout title="Reports" subtitle="Reports from clients about coaches and reviews.">
      <StatusChips label="Filter reports" options={FILTERS} counts={counts} value={filter} onChange={setFilter} />
      {error && <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p>}
      {!loading && !error && items.length === 0 && <p className="mt-8 text-center text-sm text-slate-500">{!loading && !error && items.length === 0 && <EmptyState title="Nothing here" message="Try another filter." />}</p>}
      <ul className="space-y-3">
        {items.map((r) => (
          <ModerationCard key={r.id} actions={actionsFor(r)}>
            <p className="font-semibold capitalize text-slate-900">{r.reason}</p>
            <p className="text-sm text-slate-700">
              {r.review ? `Review of ${r.coach.name}` : `Coach: ${r.coach.name}`} ({r.coach.status})
            </p>
            {r.review && (
              <p className="mt-2 rounded-xl bg-lavender px-3 py-2 text-sm text-slate-600">
                {r.review.author}, {r.review.rating}/5 ({r.review.status}): {r.review.body || "No text"}
              </p>
            )}
            {r.details && <p className="mt-2 text-sm text-slate-600">Reporter says: {r.details}</p>}
            {r.resolutionNote && <p className="mt-2 text-sm text-slate-500">Note: {r.resolutionNote}</p>}
            <p className="mt-2 text-xs text-slate-500">
              {r.reporter.email || r.reporter.name} · {formatDateTime(r.createdAt)}
            </p>
          </ModerationCard>
        ))}
      </ul>
    </AdminLayout>
  );
}