import { useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { LogOut, MoreHorizontal } from "lucide-react";
import { ADMIN_MORE, ADMIN_TABS } from "../../lib/adminSections.js";
import { useAdminCounts } from "../../hooks/useAdminCounts.js";
import { useAdminOverview } from "../../hooks/useAdminApi.js";
import { useAuth } from "../../hooks/useAuth.js";
import { apiEnabled } from "../../services/apiClient.js";

const itemClass = "flex min-h-[44px] w-full flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium active:scale-95";
const rowClass = "flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 font-medium text-slate-800 active:bg-lavender";
const pill = (active) => `relative flex h-8 w-12 items-center justify-center rounded-full ${active ? "bg-brand/10 text-brand" : "text-slate-500"}`;
const visible = (s) => apiEnabled || !s.apiOnly;

export default function AdminNav() {
  const { pathname } = useLocation();
  const { logOut } = useAuth();
  const overview = useAdminOverview();
  const counts = { ...useAdminCounts(), reports: overview?.openReports };
  const dialog = useRef(null);
  const moreActive = ADMIN_MORE.some((s) => pathname.startsWith(s.to));

  return (
    <>
      <nav aria-label="Admin sections" className="fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2 rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]">
        <ul className="grid auto-cols-fr grid-flow-col px-1 pt-2">
          {ADMIN_TABS.filter(visible).map(({ to, label, icon: Icon, end, countKey }) => (
            <li key={to}>
              <NavLink to={to} end={end} className={itemClass}>
                {({ isActive }) => (
                  <>
                    <span className={pill(isActive)}>
                      <Icon size={21} aria-hidden="true" />
                      {counts[countKey] > 0 && (
                        <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                          {counts[countKey]}
                          <span className="sr-only"> pending</span>
                        </span>
                      )}
                    </span>
                    <span className={isActive ? "text-brand" : "text-slate-500"}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
          <li>
            <button type="button" aria-haspopup="dialog" onClick={() => dialog.current.showModal()} className={itemClass}>
              <span className={pill(moreActive)}>
                <MoreHorizontal size={21} aria-hidden="true" />
              </span>
              <span className={moreActive ? "text-brand" : "text-slate-500"}>More</span>
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={dialog}
        aria-label="More admin sections"
        onClick={(e) => e.target === e.currentTarget && dialog.current.close()}
        className="mx-auto mb-0 mt-auto w-full max-w-[430px] rounded-t-3xl bg-white p-0 backdrop:bg-slate-900/50"
      >
        <ul className="p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {ADMIN_MORE.filter(visible).map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link to={to} onClick={() => dialog.current.close()} className={rowClass}>
                <Icon size={20} aria-hidden="true" className="text-brand" /> {label}
              </Link>
            </li>
          ))}
          <li className="mt-2 border-t border-slate-100 pt-2">
            <button type="button" onClick={logOut} className={`${rowClass} !text-rose-600`}>
              <LogOut size={20} aria-hidden="true" /> Log out
            </button>
          </li>
        </ul>
      </dialog>
    </>
  );
}