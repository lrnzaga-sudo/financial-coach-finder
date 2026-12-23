import { Link } from "react-router-dom";
import { ClipboardList, Flag, ShieldCheck, Star, UserX } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import { useAdminCounts } from "../hooks/useAdminCounts.js";
import { useAuth } from "../hooks/useAuth.js";
import { useAdminOverview } from "../hooks/useAdminApi.js";
import { apiEnabled } from "../services/apiClient.js";

const CARDS = [
  { to: "/admin/applications", label: "Applications waiting", countKey: "applications", remoteKey: "pendingApplications", icon: ClipboardList },
  { to: "/admin/credentials", label: "Credentials to check", countKey: "credentials", remoteKey: "pendingCredentials", icon: ShieldCheck },
  { to: "/admin/reports", label: "Open reports", remoteKey: "openReports", icon: Flag, apiOnly: true },
  { to: "/admin/reviews", label: "Hidden reviews", remoteKey: "hiddenReviews", icon: Star, apiOnly: true },
  { to: "/admin/coaches", label: "Suspended coaches", remoteKey: "suspendedCoaches", icon: UserX, apiOnly: true },
];

export default function AdminHome() {
  const localCounts = useAdminCounts();
  const overview = useAdminOverview();
  const cards = CARDS.filter((c) => apiEnabled || !c.apiOnly);
  const value = (c) => (apiEnabled ? overview?.[c.remoteKey] ?? "–" : localCounts[c.countKey]);
  const { user } = useAuth();

  return (
    <AdminLayout title="Admin" subtitle={user ? `Signed in as ${user.email}` : undefined}>
      <ul className="grid grid-cols-2 gap-3">
        {cards.map((card) => {
          const { to, label, icon: Icon } = card;
          return (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-sm transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="mt-3 text-3xl font-bold text-slate-900">{value(card)}</span>
              <span className="text-sm text-slate-500">{label}</span>
            </Link>
          </li>
          );
        })}
      </ul>
    </AdminLayout>
  );
}