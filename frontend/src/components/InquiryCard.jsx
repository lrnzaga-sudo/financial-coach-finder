import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import InquiryStatusBadge from "./InquiryStatusBadge.jsx";
import { formatDate } from "../lib/format.js";

/** One row in the inquiry history. The whole card is a single link. */
export default function InquiryCard({ inquiry }) {
  return (
    <Link
      to={`/inquiries/${inquiry.id}`}
      className="block rounded-2xl bg-white p-4 shadow-sm transition active:scale-[0.98]"
    >
      <div className="flex items-start gap-3">
        <img
          src={inquiry.coachPhoto}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="h-12 w-12 shrink-0 rounded-full bg-slate-200 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-semibold text-slate-900">{inquiry.coachName}</h3>
            <InquiryStatusBadge status={inquiry.status} />
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Sent {formatDate(inquiry.createdAt)}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-600">{inquiry.message}</p>
      <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-brand">
        View details
        <ChevronRight size={16} aria-hidden="true" />
      </p>
    </Link>
  );
}
