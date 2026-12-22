import { useState } from "react";
import CoachBookings from "./CoachBookings.jsx";
import AvailabilityEditor from "./AvailabilityEditor.jsx";

const VIEWS = [
  { key: "bookings", label: "Bookings" },
  { key: "availability", label: "Availability" },
];

export default function CoachSchedule({ coachId, onMessage }) {
  const [view, setView] = useState("bookings");

  return (
    <div>
      <div role="group" aria-label="Schedule view" className="mb-4 grid grid-cols-2 gap-2">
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
      {view === "bookings" ? (
        <CoachBookings coachId={coachId} onMessage={onMessage} />
      ) : (
        <AvailabilityEditor coachId={coachId} />
      )}
    </div>
  );
}