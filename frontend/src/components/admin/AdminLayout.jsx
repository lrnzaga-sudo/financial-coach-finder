import { ShieldCheck } from "lucide-react";
import PageHeader from "../PageHeader.jsx";
import AdminNav from "./AdminNav.jsx";
import { apiEnabled } from "../../services/apiClient.js";

export default function AdminLayout({ title, subtitle, showBack = false, fallback = "/admin", children }) {
  return (
    <div className="min-h-dvh bg-lavender pb-32">
      <PageHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        fallback={fallback}
        right={
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
            <ShieldCheck size={14} aria-hidden="true" /> Admin
          </span>
        }
      />
      <main className="space-y-4 px-5 pt-1">
        {!apiEnabled && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">Demo mode. Access is checked in this browser only.</p>
        )}
        {children}
      </main>
      <AdminNav />
    </div>
  );
}