import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, RotateCcw, Trash2 } from "lucide-react";
import { COACHES } from "../data/coaches.js";
import { useInquiries } from "../hooks/useInquiries.js";
import { EVENT_LABELS, STATUS_META } from "../lib/inquiryStatus.js";
import { formatDateTime } from "../lib/format.js";
import PageHeader from "../components/PageHeader.jsx";
import InquiryStatusBadge from "../components/InquiryStatusBadge.jsx";
import ConfirmPanel from "../components/ConfirmPanel.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";

export default function InquiryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { items, close, reopen, markReplied, remove } = useInquiries();
  const [confirmDelete, setConfirmDelete] = useState(false);

  // items only holds the signed-in client's own inquiries, so other ids never resolve.
  const inquiry = items.find((i) => i.id === id);

  if (!inquiry) {
    return (
      <div className="min-h-dvh pb-32">
        <PageHeader title="Inquiry" fallback="/inquiries" />
        <main className="flex flex-col items-center px-6 pt-16 text-center">
          <h2 className="text-xl font-semibold">Inquiry not found</h2>
          <p className="mt-1 text-sm text-slate-500">It may have been deleted.</p>
          <Link to="/inquiries" className="mt-4 min-h-[44px] font-semibold text-brand active:scale-95">
            Back to my inquiries
          </Link>
        </main>
        <BottomTabBar />
      </div>
    );
  }

  // The coach may no longer be listed. The snapshot on the inquiry still renders.
  const coach = COACHES.find((c) => c.id === inquiry.coachId);
  const isClosed = inquiry.status === "closed";

  const handleDelete = () => {
    remove(inquiry.id);
    navigate("/inquiries", { replace: true });
  };

  return (
    <div className="min-h-dvh pb-32">
      <PageHeader title="Inquiry details" fallback="/inquiries" />

      <main className="space-y-4 px-5 pt-2">
        {/* Coach + status */}
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={inquiry.coachPhoto}
              alt={`Portrait of ${inquiry.coachName}`}
              className="h-14 w-14 shrink-0 rounded-full bg-slate-200 object-cover"
            />
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold text-slate-900">{inquiry.coachName}</h2>
              <div className="mt-1">
                <InquiryStatusBadge status={inquiry.status} />
              </div>
            </div>
          </div>
          {coach && (
            <Link
              to={`/coaches/${coach.id}`}
              className="mt-4 flex h-11 w-full items-center justify-center rounded-full border border-brand font-semibold text-brand active:scale-95"
            >
              View coach profile
            </Link>
          )}
        </section>

        {/* Message */}
        <section aria-labelledby="message-title" className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 id="message-title" className="font-semibold text-slate-900">
            Your message
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{inquiry.message}</p>
          <p className="mt-3 text-xs text-slate-500">
            Sent as {inquiry.name} ({inquiry.email})
          </p>
        </section>

        {/* Timeline */}
        <section aria-labelledby="timeline-title" className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 id="timeline-title" className="font-semibold text-slate-900">
            Activity
          </h2>
          <ol className="mt-3 space-y-4">
            {[...inquiry.history].reverse().map((h, index) => (
              <li key={`${h.event}-${h.at}-${index}`} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                    STATUS_META[h.event]?.dot ?? "bg-slate-300"
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-slate-900">{EVENT_LABELS[h.event] ?? h.event}</p>
                  <p className="text-xs text-slate-500">{formatDateTime(h.at)}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-slate-500">
            Replies from the coach arrive in your email inbox at {inquiry.email}.
          </p>
        </section>

        {/* Manage */}
        <section className="space-y-3">
          {isClosed ? (
            <button
              type="button"
              onClick={() => reopen(inquiry.id)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white font-semibold text-slate-700 active:scale-95"
            >
              <RotateCcw size={18} aria-hidden="true" />
              Reopen inquiry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => close(inquiry.id)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 active:scale-95"
            >
              <CheckCircle2 size={18} aria-hidden="true" />
              Mark as resolved
            </button>
          )}

          {confirmDelete ? (
            <ConfirmPanel
              title="Delete this inquiry?"
              message="It is removed from your history. The coach keeps the email you already sent."
              confirmLabel="Delete"
              onConfirm={handleDelete}
              onCancel={() => setConfirmDelete(false)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-rose-500 active:scale-95"
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete inquiry
            </button>
          )}

          {/* Stand-in for the backend until replies exist. Stripped from production builds. */}
          {import.meta.env.DEV && inquiry.status === "sent" && (
            <button
              type="button"
              onClick={() => markReplied(inquiry.id)}
              className="h-11 w-full rounded-full border border-dashed border-slate-400 text-xs font-medium text-slate-500 active:scale-95"
            >
              Dev only: simulate coach reply
            </button>
          )}
        </section>
      </main>

      <BottomTabBar />
    </div>
  );
}
