import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import { useAdminCounts } from "../hooks/useAdminCounts.js";
import { useAuth } from "../hooks/useAuth.js";
import { useAdminOverview } from "../hooks/useAdminApi.js";
import { apiEnabled } from "../services/apiClient.js";
import { ADMIN_MORE, ADMIN_TABS } from "../lib/adminSections.js";

const REMOTE = {
  "/admin/applications": "pendingApplications",
  "/admin/credentials": "pendingCredentials",
  "/admin/reports": "openReports",
  "/admin/reviews": "hiddenReviews",
  "/admin/coaches": "suspendedCoaches",
};

export default function AdminHome() {
  const local = useAdminCounts();
  const overview = useAdminOverview();
  const { user } = useAuth();
  const sections = [...ADMIN_TABS.slice(1), ...ADMIN_MORE].filter((s) => apiEnabled || !s.apiOnly);
  const value = (s) => (REMOTE[s.to] ? (apiEnabled ? overview?.[REMOTE[s.to]] : local[s.countKey]) : undefined);
  const waiting = sections.filter((s) => s.countKey).reduce((sum, s) => sum + Number(value(s) ?? 0), 0);

  return (
    <AdminLayout title="Overview" subtitle={user ? `Signed in as ${user.email}` : undefined}>
      <section className="rounded-3xl bg-brand-deep p-5 text-white shadow-lg shadow-brand/30">
        <p className="text-sm text-white/80">Waiting for your review</p>
        <p className="mt-1 text-4xl font-bold">{apiEnabled && !overview ? "–" : waiting}</p>
      </section>

      <ul className="grid grid-cols-2 gap-3">
        {sections.map((s) => (
          <li key={s.to}>
            <Link to={s.to} className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-sm transition active:scale-95">
              <span className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <s.icon size={20} aria-hidden="true" />
                </span>
                <ChevronRight size={18} aria-hidden="true" className="text-slate-400" />
              </span>
              {REMOTE[s.to] && <span className="mt-3 text-2xl font-bold text-slate-900">{value(s) ?? "–"}</span>}
              <span className={`text-sm text-slate-500 ${REMOTE[s.to] ? "" : "mt-3"}`}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </AdminLayout>
  );
}