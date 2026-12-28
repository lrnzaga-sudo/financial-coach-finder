import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Heart, Trash2 } from "lucide-react";
import { useCoaches } from "../hooks/useCoaches.js";
import { apiEnabled } from "../services/apiClient.js";
import { useFavorites } from "../hooks/useFavorites.js";
import { useAuth } from "../hooks/useAuth.js";
import { loginPath, signupPath } from "../lib/nav.js";
import PageHeader from "../components/PageHeader.jsx";
import CoachCard from "../components/CoachCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ConfirmPanel from "../components/ConfirmPanel.jsx";
import UndoToast from "../components/UndoToast.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";

const SORT_OPTIONS = [
  { value: "recent", label: "Recently saved" },
  { value: "rating", label: "Top rated" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "name", label: "Name A–Z" },
];

const UNDO_MS = 5000;

export default function Saved() {
  const { items, count, remove, add, clear } = useFavorites();
  const { isAuthenticated } = useAuth();
  const { coaches, loading, error } = useCoaches();
  const [sort, setSort] = useState("recent");
  const [confirmClear, setConfirmClear] = useState(false);
  const [undo, setUndo] = useState(null); // { coachId, savedAt, name }
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Join saved ids to coach records. A coach that no longer exists is skipped.
  const saved = useMemo(() => {
    const byId = new Map(coaches.map((c) => [String(c.id), c]));
    const list = items.map((i) => byId.get(String(i.coachId))).filter(Boolean);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    if (sort === "price-asc") list.sort((a, b) => a.hourlyRate - b.hourlyRate);
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    return list; // "recent" is already newest first
  }, [coaches, items, sort]);

  const handleRemove = (coachId) => {
    const item = items.find((i) => String(i.coachId) === String(coachId));
    const coach = coaches.find((c) => String(c.id) === String(coachId));
    if (!item) return;
    remove(item.coachId);
    if (!coach) return;
    clearTimeout(timer.current);
    setUndo({ coachId: item.coachId, savedAt: item.savedAt, name: coach.name });
    timer.current = setTimeout(() => setUndo(null), UNDO_MS);
  };

  const handleUndo = () => {
    if (!undo) return;
    clearTimeout(timer.current);
    add(undo.coachId, undo.savedAt); // keeps its original place in "Recently saved"
    setUndo(null);
  };

  const handleClear = () => {
    clearTimeout(timer.current);
    setUndo(null);
    clear();
    setConfirmClear(false);
  };

  return (
    <div className="min-h-dvh pb-32">
      <PageHeader
        showMenu
        title="Saved coaches"
        subtitle={`${count} ${count === 1 ? "coach" : "coaches"}`}
        showBack={false}
        right={
          count > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 active:scale-95"
            >
              <Trash2 size={16} aria-hidden="true" />
              Clear all
            </button>
          )
        }
      />

      <main className="space-y-4 px-5 pt-2">
        {!isAuthenticated && count > 0 && (
          <div className="rounded-2xl bg-brand-deep p-4 text-white shadow-lg shadow-brand-deep/30">
            <p className="font-semibold">Keep your list with an account</p>
            <p className="mt-1 text-sm text-violet-200">
              Your saved coaches are stored on this device. Sign in to keep them with your account.
            </p>
            <div className="mt-3 flex gap-2">
              <Link
                to={signupPath("/saved")}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-white text-sm font-semibold text-brand-deep active:scale-95"
              >
                Create account
              </Link>
              <Link
                to={loginPath("/saved")}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-white/40 text-sm font-semibold text-white active:scale-95"
              >
                Log in
              </Link>
            </div>
          </div>
        )}

        {confirmClear && (
          <ConfirmPanel
            title="Remove all saved coaches?"
            message={`This removes ${count} ${count === 1 ? "coach" : "coaches"} from your list.`}
            confirmLabel="Remove all"
            onConfirm={handleClear}
            onCancel={() => setConfirmClear(false)}
          />
        )}

        {loading ? (
          <p role="status" className="text-center text-sm text-slate-500">Loading...</p>
        ) : error ? (
          <p role="alert" className="text-center text-sm text-rose-600">{error}</p>
        ) : saved.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved coaches yet"
            message="Tap the heart on a coach to keep them here for later."
            actionLabel="Browse coaches"
            actionTo="/coaches"
          />
        ) : (
          <>
            <div className="flex justify-end">
              <label className="relative">
                <span className="sr-only">Sort saved coaches</span>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-11 appearance-none rounded-full border border-slate-200 bg-white pl-4 pr-9 text-sm font-medium text-slate-700 focus:border-brand focus:outline-none"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
              </label>
            </div>

            <ul className="space-y-4">
              {saved.map((coach) => (
                <li key={coach.id}>
                  <CoachCard coach={coach} saved onToggleSave={handleRemove} promoted={apiEnabled ? coach.isFeatured : undefined} />
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      {undo && <UndoToast message={`${undo.name} removed`} onUndo={handleUndo} />}
      <BottomTabBar />
    </div>
  );
}