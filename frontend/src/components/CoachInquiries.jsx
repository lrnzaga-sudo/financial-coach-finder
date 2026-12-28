import { useEffect, useState } from "react";
import { api } from "../services/apiClient.js";
import { formatDate } from "../lib/format.js";

export default function CoachInquiries() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api(`/coach/inquiries?page=${page}`)
      .then((res) => {
        if (cancelled) return;
        setItems((prev) => (page === 1 ? res.data : [...prev, ...res.data.filter((i) => !prev.some((p) => p.id === i.id))]));
        setLastPage(res.meta.lastPage);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">No inquiries yet.</p>
      )}
      {items.map((i) => (
        <article key={i.id} className="space-y-2 rounded-2xl bg-white p-5 shadow-sm">
          <header className="flex justify-between gap-3">
            <h3 className="font-semibold text-slate-900">{i.name}</h3>
            <span className="shrink-0 text-xs text-slate-500">{formatDate(i.createdAt)}</span>
          </header>
          <p className="whitespace-pre-line break-words text-sm text-slate-700">{i.message}</p>
          <a href={`mailto:${i.email}`} className="inline-flex min-h-[44px] items-center break-all text-sm font-semibold text-brand">
            Reply to {i.email}
          </a>
        </article>
      ))}
      {loading && <p role="status" className="text-center text-sm text-slate-500">Loading...</p>}
      {!loading && page < lastPage && (
        <button type="button" onClick={() => setPage((p) => p + 1)} className="h-11 w-full rounded-full border border-slate-300 font-semibold text-slate-700">
          Load more
        </button>
      )}
    </div>
  );
}