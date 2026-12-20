import { Link } from "react-router-dom";
import { ClipboardList, ShieldCheck } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import { useAdminCounts } from "../hooks/useAdminCounts.js";
import { useAuth } from "../hooks/useAuth.js";

const CARDS = [
  { to: "/admin/applications", label: "Applications waiting", countKey: "applications", icon: ClipboardList },
  { to: "/admin/credentials", label: "Credentials to check", countKey: "credentials", icon: ShieldCheck },
];

export default function AdminHome() {
  const counts = useAdminCounts();
  const { user } = useAuth();

  return (
    <AdminLayout title="Admin" subtitle={user ? `Signed in as ${user.email}` : undefined}>
      <ul className="grid grid-cols-2 gap-3">
        {CARDS.map(({ to, label, countKey, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-sm transition active:scale-95"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="mt-3 text-3xl font-bold text-slate-900">{counts[countKey]}</span>
              <span className="text-sm text-slate-500">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </AdminLayout>
  );
}