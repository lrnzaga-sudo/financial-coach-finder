import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import PageHeader from "../components/PageHeader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusChips from "../components/admin/StatusChips.jsx";
import BookingCard from "../components/booking/BookingCard.jsx";
import { useMyBookings } from "../hooks/useScheduling.js";
import { browserTimeZone } from "../lib/timezone.js";
import ReminderSettings from "../components/booking/ReminderSettings.jsx";
import MessagesLink from "../components/messaging/MessagesLink.jsx";

const TABS = [
  { key: "current", label: "Current", empty: "No session is in progress right now." },
  { key: "upcoming", label: "Upcoming", empty: "Book a time with a coach and it will show up here." },
  { key: "past", label: "Past", empty: "Completed and cancelled sessions will appear here." },
];

export default function Bookings() {
  const { upcoming, past, cancel } = useMyBookings();
  const [tab, setTab] = useState("upcoming");
  const [now, setNow] = useState(Date.now);

  // Re-check every 30 seconds so sessions move between groups while the page is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const active = upcoming.filter((b) => Date.parse(b.endsAt) > now);
  const groups = {
    current: active.filter((b) => Date.parse(b.startsAt) <= now),
    upcoming: active.filter((b) => Date.parse(b.startsAt) > now),
    past: [...upcoming.filter((b) => !active.includes(b)), ...past].sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
  };
  const list = groups[tab];

  return (
    <div className="min-h-dvh bg-lavender pb-10">
      <PageHeader
        title="My bookings"
        subtitle={`Times shown in ${browserTimeZone().replace(/_/g, " ")}`}
        fallback="/profile"
        right={<MessagesLink />}
      />
      <main className="space-y-4 px-5">
        <ReminderSettings />

        <StatusChips
          label="Filter bookings"
          options={TABS}
          counts={{ current: groups.current.length, upcoming: groups.upcoming.length, past: groups.past.length }}
          value={tab}
          onChange={setTab}
        />

        {list.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={`No ${tab} sessions`}
            message={TABS.find((t) => t.key === tab).empty}
            actionLabel={tab === "upcoming" ? "Find a coach" : undefined}
            actionTo={tab === "upcoming" ? "/coaches" : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {list.map((b) => (
              <BookingCard key={b.id} booking={b} onCancel={cancel} />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}