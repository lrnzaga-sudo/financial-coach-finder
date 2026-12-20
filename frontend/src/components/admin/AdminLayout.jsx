import { Link } from "react-router-dom";
import PageHeader from "../PageHeader.jsx";
import AdminNav from "./AdminNav.jsx";

export default function AdminLayout({ title, subtitle, showBack = false, fallback = "/admin", children }) {
  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <PageHeader
        title={title}
        subtitle={subtitle}
        showBack={showBack}
        fallback={fallback}
        right={
          <Link to="/" className="flex min-h-[44px] shrink-0 items-center text-sm font-semibold text-brand">
            View site
          </Link>
        }
      />
      <AdminNav />
      <main className="mt-3 space-y-4 px-5">
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Admin preview. Access is checked in this browser only. Enforce roles on the server before launch.
        </p>
        {children}
      </main>
    </div>
  );
}