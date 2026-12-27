import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CalendarDays, MessageSquare } from "lucide-react";
import CoachMessages from "../components/messaging/CoachMessages.jsx";
import CoachSchedule from "../components/booking/CoachSchedule.jsx";
import NotificationsLink from "../components/NotificationsLink.jsx";
import { useCoachConversations } from "../hooks/useMessages.js";
import { TrendingUp } from "lucide-react";
import GrowthTab from "../components/growth/GrowthTab.jsx";
import { BadgeCheck } from "lucide-react";
import CredentialsManager from "../components/CredentialsManager.jsx";

/** Dashboard for a real coach account. Only tabs that use server data are shown. */
export default function LinkedCoachDashboard({ user }) {
  const [tab, setTab] = useState("messages");
  const [chatId, setChatId] = useState(null);
  const { unreadTotal } = useCoachConversations(user.coachId);

  const tabs = [
    { key: "messages", label: "Messages", icon: MessageSquare, badge: unreadTotal },
    { key: "schedule", label: "Schedule", icon: CalendarDays },
    { key: "growth", label: "Growth", icon: TrendingUp },
    { key: "credentials", label: "Credentials", icon: BadgeCheck },
  ];

  return (
    <div className="min-h-dvh px-5 pb-10 pt-4">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Back to home" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">Coach dashboard</p>
          <h1 className="truncate text-2xl font-bold text-slate-900">Hi, {user.name.split(" ")[0]}</h1>
        </div>
        <NotificationsLink />
      </header>

      <div role="tablist" aria-label="Dashboard sections" className="mt-5 flex rounded-full bg-white p-1 shadow-sm">
        {tabs.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold ${tab === key ? "bg-brand text-white" : "text-slate-600"}`}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
            {badge > 0 && <span className="rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">{badge}</span>}
          </button>
        ))}
      </div>

      <main role="tabpanel" className="mt-5">
        {tab === "messages" ? (
          <CoachMessages coachId={user.coachId} openId={chatId} onOpen={setChatId} />
        ) : tab === "credentials" ? (
          <CredentialsManager coachId={user.coachId} coachName={user.name} />
        ) : tab === "growth" ? (
          <GrowthTab coachId={user.coachId} />
        ) : (
          <CoachSchedule
            coachId={user.coachId}
            onMessage={(id) => {
              setChatId(id);
              setTab("messages");
            }}
          />
        )}
      </main>
    </div>
  );
}