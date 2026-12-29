import { useState } from "react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import StatusChips from "../components/admin/StatusChips.jsx";
import ModerationCard from "../components/admin/ModerationCard.jsx";
import { useAdminList } from "../hooks/useAdminApi.js";
import { reinstateCoach, suspendCoach } from "../services/moderationApi.js";
import EmptyState from "../components/EmptyState.jsx";
import StatusBadge from "../components/admin/StatusBadge.jsx";

const FILTERS = [
  { key: "approved", label: "Live" },
  { key: "suspended", label: "Suspended" },
  { key: "all", label: "All" },
];

export default function AdminCoaches() {
  const [filter, setFilter] = useState("approved");
  const { items, counts, loading, error, reload } = useAdminList("/admin/coaches", filter);

  const done = (fn) => async (text) => {
    await fn(text);
    reload();
  };

  const actionsFor = (c) =>
    c.status === "approved"
      ? [{ label: "Suspend", tone: "danger", needsReason: true, run: done((reason) => suspendCoach(c.id, reason)) }]
      : c.status === "suspended"
        ? [{ label: "Reinstate", tone: "primary", run: done(() => reinstateCoach(c.id)) }]
        : [];

  return (
    <AdminLayout title="Coaches" subtitle="Suspending a coach removes them from the directory right away.">
      <StatusChips label="Filter coaches" options={FILTERS} counts={counts} value={filter} onChange={setFilter} />
      {error && <p role="alert" className="mt-4 text-sm text-rose-600">{error}</p>}
      {!loading && !error && items.length === 0 && <p className="mt-8 text-center text-sm text-slate-500">{!loading && !error && items.length === 0 && <EmptyState title="Nothing here" message="Try another filter." />}</p>}
      <ul className="space-y-3">
        {items.map((c) => (
          <ModerationCard key={c.id} actions={actionsFor(c)}>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-slate-900">{c.name}</span>
              <StatusBadge status={c.status} />
            </div>
            <p className="text-sm text-slate-600">
              {c.city} · {c.rating} ★ ({c.reviewCount}) · {c.email || "no email"}
            </p>
            {c.suspensionReason && <p className="mt-2 text-sm text-slate-500">Suspended because: {c.suspensionReason}</p>}
          </ModerationCard>
        ))}
      </ul>
    </AdminLayout>
  );
}