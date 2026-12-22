import { useState } from "react";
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
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past & cancelled" },
];

export default function Bookings() {
  const { upcoming, past, cancel } = useMyBookings();
  const [tab, setTab] = useState("upcoming");
  const list = tab === "upcoming" ? upcoming : past;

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
          counts={{ upcoming: upcoming.length, past: past.length }}
          value={tab}
          onChange={setTab}
        />

        {list.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={tab === "upcoming" ? "No upcoming sessions" : "Nothing here yet"}
            message={
              tab === "upcoming"
                ? "Book a time with a coach and it will show up here."
                : "Completed and cancelled sessions will appear here."
            }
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