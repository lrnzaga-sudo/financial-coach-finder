import { STATUS_META } from "../lib/inquiryStatus.js";

export default function InquiryStatusBadge({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.sent;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${meta.badge}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
