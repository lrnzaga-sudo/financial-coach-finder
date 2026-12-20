import { NavLink } from "react-router-dom";
import { ADMIN_SECTIONS } from "../../lib/adminSections.js";
import { useAdminCounts } from "../../hooks/useAdminCounts.js";

export default function AdminNav() {
  const counts = useAdminCounts();

  return (
    <nav aria-label="Admin sections" className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-1">
      {ADMIN_SECTIONS.map((s) => {
        const n = s.countKey ? counts[s.countKey] : 0;
        return (
          <NavLink
            key={s.to}
            to={s.to}
            end={s.end}
            className={({ isActive }) =>
              `flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
                isActive ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
              }`
            }
          >
            {s.label}
            {n > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-xs font-semibold leading-none text-white">
                {n}
                <span className="sr-only"> pending</span>
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}