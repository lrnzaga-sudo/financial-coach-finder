import { useState } from "react";
import { Mail } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout.jsx";
import EmptyState from "../components/EmptyState.jsx";
import TextField from "../components/TextField.jsx";
import { useOutbox } from "../hooks/useOutbox.js";
import { processReminders } from "../services/remindersService.js";
import { formatDateTime } from "../lib/format.js";

const KINDS = {
  "booking.confirmed": "Booking confirmed",
  "booking.cancelled": "Booking cancelled",
  "booking.reminder": "Reminder",
  "message.new": "New message",
  "subscription.started": "Plan started",
  "subscription.scheduled": "Plan change scheduled",
  "subscription.canceled": "Plan canceled",
  "subscription.resumed": "Plan resumed",
};

export default function AdminOutbox() {
  const outbox = useOutbox();
  const [hours, setHours] = useState("0");
  const [ran, setRan] = useState(false);

  const run = () => {
    processReminders(Date.now() + (Number(hours) || 0) * 3600000);
    setRan(true);
  };

  return (
    <AdminLayout title="Email outbox" subtitle="Messages the backend would send.">
      <section aria-labelledby="ob-test" className="space-y-3 rounded-3xl bg-white p-5 shadow-sm">
        <h2 id="ob-test" className="font-semibold text-slate-900">
          Test the reminder check
        </h2>
        <TextField
          variant="filled"
          id="ob-hours"
          label="Pretend it is this many hours from now"
          type="number"
          inputMode="numeric"
          value={hours}
          onChange={(e) => {
            setHours(e.target.value);
            setRan(false);
          }}
          help="Example: 23 to trigger the 24-hour reminder for a session tomorrow."
        />
        <button
          type="button"
          onClick={run}
          className="flex h-12 w-full items-center justify-center rounded-full bg-brand font-semibold text-white active:scale-95"
        >
          Run reminder check
        </button>
        {ran && (
          <p role="status" className="text-sm text-emerald-600">
            Check complete. New messages appear below.
          </p>
        )}
      </section>

      {outbox.length === 0 ? (
        <EmptyState icon={Mail} title="Outbox is empty" message="Booking, cancellation and reminder emails will appear here." />
      ) : (
        <ul className="space-y-3">
          {outbox.map((m) => (
            <li key={m.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{m.subject}</p>
                <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                  {KINDS[m.kind] ?? m.kind}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                To {m.toRole} ({m.toId}) · {formatDateTime(m.at)}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{m.body}</p>
            </li>
          ))}
        </ul>
      )}
    </AdminLayout>
  );
}