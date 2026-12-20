import { useMemo, useState } from "react";
import { MessageSquareText } from "lucide-react";
import { useInquiries } from "../hooks/useInquiries.js";
import { STATUS_FILTERS } from "../lib/inquiryStatus.js";
import PageHeader from "../components/PageHeader.jsx";
import ChipRow, { Chip } from "../components/ChipRow.jsx";
import InquiryCard from "../components/InquiryCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import BottomTabBar from "../components/BottomTabBar.jsx";

export default function Inquiries() {
  const { items } = useInquiries();
  const [filter, setFilter] = useState("all");

  const counts = useMemo(() => {
    const c = { all: items.length, sent: 0, replied: 0, closed: 0 };
    items.forEach((i) => {
      c[i.status] += 1;
    });
    return c;
  }, [items]);

  const visible = filter === "all" ? items : items.filter((i) => i.status === filter);

  return (
    <div className="min-h-dvh pb-32">
      <PageHeader
        title="My inquiries"
        subtitle={`${items.length} ${items.length === 1 ? "message" : "messages"}`}
        fallback="/profile"
      />

      <main className="space-y-4 px-5 pt-2">
        {items.length > 0 && (
          <ChipRow label="Filter by status">
            {STATUS_FILTERS.map((f) => (
              <Chip key={f.value} active={filter === f.value} onClick={() => setFilter(f.value)}>
                {f.label} ({counts[f.value]})
              </Chip>
            ))}
          </ChipRow>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="No inquiries yet"
            message="When you message a coach, the conversation is tracked here."
            actionLabel="Find a coach"
            actionTo="/coaches"
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="Nothing in this view"
            message="No inquiries match this status."
            actionLabel="Show all"
            onClear={() => setFilter("all")}
          />
        ) : (
          <ul className="space-y-4">
            {visible.map((inquiry) => (
              <li key={inquiry.id}>
                <InquiryCard inquiry={inquiry} />
              </li>
            ))}
          </ul>
        )}
      </main>

      <BottomTabBar />
    </div>
  );
}
