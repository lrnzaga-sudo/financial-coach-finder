import { useState } from "react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import StatusChips from "../components/admin/StatusChips.jsx";
import ModerationCard from "../components/admin/ModerationCard.jsx";
import { Stars } from "../components/StarRating.jsx";
import { useAdminList } from "../hooks/useAdminApi.js";
import { hideReview, restoreReview } from "../services/moderationApi.js";
import { formatDateTime } from "../lib/format.js";
import EmptyState from "../components/EmptyState.jsx";
import StatusBadge from "../components/admin/StatusBadge.jsx";

const FILTERS = [
  { key: "published", label: "Published" },
  { key: "hidden", label: "Hidden" },
  { key: "all", label: "All" },
];

export default function AdminReviews() {
  const [filter, setFilter] = useState("published");
  const { items, counts, loading, error, reload } = useAdminList("/admin/reviews", filter);

  const done = (fn) => async (text) => {
    await fn(text);
    reload();
  };

  return (
    <AdminLayout title="Reviews" subtitle="Hide reviews that break the rules. Hidden reviews don't count toward ratings.">
      <StatusChips label="Filter reviews" options={FILTERS} counts={counts} value={filter} onChange={setFilter} />
      {error && <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p>}
      {!loading && !error && items.length === 0 && <EmptyState title="Nothing here" message="Try another filter." />}
      <ul className="space-y-3">
        {items.map((r) => (
          <ModerationCard
            key={r.id}
            actions={[
              r.status === "published"
                ? { label: "Hide", tone: "danger", needsReason: true, run: done((reason) => hideReview(r.id, reason)) }
                : { label: "Restore", tone: "primary", run: done(() => restoreReview(r.id)) },
            ]}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-slate-900">{r.coach.name}</span>
              <StatusBadge status={r.status} />
            </div>
            <Stars value={r.rating} size={14} />
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{r.body || "No text"}</p>
            {r.moderationReason && <p className="mt-2 text-sm text-slate-500">Hidden because: {r.moderationReason}</p>}
            <p className="mt-2 text-xs text-slate-500">
              {r.author.name} ({r.author.email}) · {formatDateTime(r.createdAt)}
            </p>
          </ModerationCard>
        ))}
      </ul>
    </AdminLayout>
  );
}