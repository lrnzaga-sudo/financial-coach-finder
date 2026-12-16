/** Placeholder shown while results load. */
export default function SkeletonCard() {
  return (
    <div aria-hidden="true" className="animate-pulse rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex gap-3">
        <div className="h-12 w-12 shrink-0 rounded-full bg-slate-200" />
        <div className="flex-1 space-y-2 pt-1">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-1/2 rounded bg-slate-200" />
        </div>
      </div>
      <div className="mt-4 h-3 w-4/5 rounded bg-slate-200" />
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 rounded-full bg-slate-200" />
        <div className="h-6 w-16 rounded-full bg-slate-200" />
        <div className="h-6 w-16 rounded-full bg-slate-200" />
      </div>
    </div>
  );
}