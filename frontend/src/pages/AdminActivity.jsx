import { History } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useAuditLog } from "../hooks/useAuditLog.js";
import { useAdminActivity } from "../hooks/useAdminApi.js";
import { apiEnabled } from "../services/apiClient.js";
import { formatDateTime } from "../lib/format.js";

const ACTIONS = {
  "application.approved": "Approved application",
  "application.rejected": "Rejected application",
  "application.reopened": "Moved application back to pending",
  "credential.verified": "Verified credential",
  "credential.rejected": "Rejected credential",
  "credential.cleared": "Cleared credential check",
  "review.hide": "Hid review",
  "review.restore": "Restored review",
  "coach.suspend": "Suspended coach",
  "coach.reinstate": "Reinstated coach",
  "report.resolve": "Resolved report",
  "report.dismiss": "Dismissed report",
};

export default function AdminActivity() {
  const local = useAuditLog();
  const remote = useAdminActivity();
  const entries = apiEnabled ? remote : local;

  return (
    <AdminLayout title="Activity" subtitle="Every admin decision, newest first.">
      {entries.length === 0 ? (
        <EmptyState
          icon={History}
          title="No activity yet"
          message="Approvals, rejections and credential checks will appear here."
        />
      ) : (
        <ul className="space-y-3">
          {entries.map((e) => (
            <li key={e.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="font-semibold text-slate-900">{ACTIONS[e.action] ?? e.action}</p>
              {e.targetLabel && <p className="text-sm text-slate-700">{e.targetLabel}</p>}
              {e.reason && (
                <p className="mt-2 rounded-xl bg-lavender px-3 py-2 text-sm text-slate-600">Reason: {e.reason}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                {e.actorEmail || "Unknown admin"} · {formatDateTime(e.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </AdminLayout>
  );
}