import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";

/** Defaults keep the directory's "no results" look. Pass props for other uses. */
export default function EmptyState({
  onClear,
  icon: Icon = SearchX,
  title = "No coaches match your filters",
  message = "Try removing a filter or broadening your search.",
  actionLabel = "Clear filters",
  actionTo,
}) {
  const actionClass =
    "mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-6 font-semibold text-white active:scale-95";

  return (
    <div role="status" className="flex flex-col items-center rounded-2xl bg-white px-6 py-10 text-center shadow-sm">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Icon size={28} aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-500">{message}</p>
      {actionTo ? (
        <Link to={actionTo} className={actionClass}>
          {actionLabel}
        </Link>
      ) : onClear ? (
        <button type="button" onClick={onClear} className={actionClass}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
