import { useState } from "react";
import AnalyticsPanel from "./AnalyticsPanel.jsx";
import PlanPanel from "./PlanPanel.jsx";

const VIEWS = [
  { key: "analytics", label: "Analytics" },
  { key: "plan", label: "Plan & billing" },
];

export default function GrowthTab({ coachId }) {
  const [view, setView] = useState("analytics");

  return (
    <div>
      <div role="group" aria-label="Growth view" className="mb-4 grid grid-cols-2 gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            aria-pressed={view === v.key}
            onClick={() => setView(v.key)}
            className={`min-h-[44px] rounded-full text-sm font-medium transition active:scale-95 ${
              view === v.key ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === "analytics" ? (
        <AnalyticsPanel coachId={coachId} onUpgrade={() => setView("plan")} />
      ) : (
        <PlanPanel coachId={coachId} />
      )}
    </div>
  );
}