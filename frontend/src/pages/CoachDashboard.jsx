import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Inbox, Pencil, LogOut, Send, Check, RotateCcw, BadgeCheck, CalendarDays, MessageSquare, TrendingUp} from "lucide-react";
import { useCoachDashboard } from "../hooks/useCoachDashboard.js";
import { useAuth } from "../hooks/useAuth.js";
import { apiEnabled } from "../services/apiClient.js";
import { validateEmail } from "../lib/validation.js";
import TextField from "../components/TextField.jsx";
import CredentialsManager from "../components/CredentialsManager.jsx";
import { DEMO_COACH_ID } from "../services/credentialsService.js";
import CoachSchedule from "../components/booking/CoachSchedule.jsx";
import CoachMessages from "../components/messaging/CoachMessages.jsx";
import { useCoachConversations } from "../hooks/useMessages.js";
import GrowthTab from "../components/growth/GrowthTab.jsx";
import LinkedCoachDashboard from "./LinkedCoachDashboard.jsx";

const STATUS = {
  new: { label: "New", cls: "bg-brand/10 text-brand" },
  replied: { label: "Replied", cls: "bg-emerald-50 text-emerald-600" },
  resolved: { label: "Resolved", cls: "bg-slate-100 text-slate-500" },
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "replied", label: "Replied" },
  { key: "resolved", label: "Resolved" },
];

function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const initials = (name) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

function StatusBadge({ status }) {
  const s = STATUS[status];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>;
}

/* ---------- signed-out gate (dev demo only) ---------- */

function CoachGate({ onSignIn }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    const msg = validateEmail(email);
    if (msg) return setError(msg);
    onSignIn(email);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-white px-5 pb-8 pt-3">
      <Link
        to="/"
        aria-label="Back to home"
        className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-900"
      >
        <ChevronLeft size={24} aria-hidden="true" />
      </Link>
      <main className="mt-2">
        <h1 className="text-center text-2xl font-bold text-slate-900">Coach sign in</h1>
        <p className="mx-auto mt-2 max-w-[280px] text-center text-sm text-slate-500">
          Manage your profile and respond to client leads.
        </p>
        <form onSubmit={submit} noValidate className="mt-8 space-y-4">
          <TextField
            variant="filled"
            id="coach-email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            error={error}
            placeholder="Enter your email"
          />
          <button
            type="submit"
            className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
          >
            Continue
          </button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-400">
          Demo access only. Secure coach authentication comes with the backend.
        </p>
      </main>
    </div>
  );
}

/* ---------- leads ---------- */

function LeadCard({ lead, onOpen }) {
  const unread = !lead.read;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(lead.id)}
        className="flex w-full items-start gap-3 rounded-3xl bg-white p-4 text-left shadow-sm transition active:scale-[0.99]"
      >
        <span
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lavender text-sm font-semibold text-brand"
        >
          {initials(lead.clientName)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className={`truncate text-slate-900 ${unread ? "font-bold" : "font-semibold"}`}>
              {lead.clientName}
            </span>
            <span className="shrink-0 text-xs text-slate-400">{timeAgo(lead.receivedAt)}</span>
          </span>
          <span className="mt-0.5 block truncate text-sm font-medium text-slate-700">{lead.topic}</span>
          <span className="mt-0.5 line-clamp-2 text-sm text-slate-500">{lead.message}</span>
          <span className="mt-2 flex items-center gap-2">
            <StatusBadge status={lead.status} />
            {unread && <span className="h-2 w-2 rounded-full bg-rose-500" aria-label="Unread" />}
          </span>
        </span>
      </button>
    </li>
  );
}

function LeadDetail({ lead, onBack, sendReply, resolveLead, reopenLead }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    try {
      sendReply(lead.id, text);
      setText("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 flex min-h-[44px] items-center gap-1 px-2 text-sm font-semibold text-brand"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        All leads
      </button>

      <section className="mt-2 rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-slate-900">{lead.clientName}</h2>
            <p className="text-sm text-slate-500">
              {lead.topic} · {timeAgo(lead.receivedAt)}
            </p>
          </div>
          <StatusBadge status={lead.status} />
        </div>

        <div className="mt-4 space-y-3">
          <div className="rounded-2xl rounded-tl-md bg-lavender px-4 py-3 text-sm text-slate-900">
            {lead.message}
          </div>
          {lead.replies.map((r) => (
            <div key={r.id} className="flex flex-col items-end">
              <div className="max-w-[90%] rounded-2xl rounded-tr-md bg-brand px-4 py-3 text-sm text-white">
                {r.text}
              </div>
              <span className="mt-1 text-xs text-slate-400">You · {timeAgo(r.at)}</span>
            </div>
          ))}
        </div>

        {lead.status === "resolved" ? (
          <button
            type="button"
            onClick={() => reopenLead(lead.id)}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-lavender font-semibold text-brand transition active:scale-95"
          >
            <RotateCcw size={18} aria-hidden="true" />
            Reopen lead
          </button>
        ) : (
          <form onSubmit={submit} noValidate className="mt-5">
            <label htmlFor="reply" className="mb-1.5 block text-sm font-medium text-slate-900">
              Your reply
            </label>
            <textarea
              id="reply"
              rows={4}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "reply-error" : undefined}
              placeholder="Introduce yourself and suggest next steps..."
              className={`w-full resize-none rounded-2xl border bg-lavender px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 ${
                error ? "border-rose-400" : "border-transparent focus:border-brand"
              }`}
            />
            {error && (
              <p id="reply-error" role="alert" className="mt-1 text-xs text-rose-500">
                {error}
              </p>
            )}
            <div className="mt-3 flex gap-3">
              <button
                type="submit"
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
              >
                <Send size={18} aria-hidden="true" />
                Send reply
              </button>
              <button
                type="button"
                onClick={() => resolveLead(lead.id)}
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-lavender px-5 font-semibold text-slate-900 transition active:scale-95"
              >
                <Check size={18} aria-hidden="true" />
                Resolve
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function LeadsTab({ dash }) {
  const { leads, markRead, sendReply, resolveLead, reopenLead } = dash;
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState(null);

  const open = leads.find((l) => l.id === openId);
  if (open) {
    return (
      <LeadDetail
        lead={open}
        onBack={() => setOpenId(null)}
        sendReply={sendReply}
        resolveLead={resolveLead}
        reopenLead={reopenLead}
      />
    );
  }

  const visible = [...leads]
    .filter((l) => filter === "all" || l.status === filter)
    .sort((a, b) => new Date(b.receivedAt) - new Date(a.receivedAt));

  return (
    <div>
      <div role="group" aria-label="Filter leads" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition active:scale-95 ${
              filter === f.key ? "bg-brand text-white" : "bg-white text-slate-700 shadow-sm"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="mt-10 flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand shadow-sm">
            <Inbox size={26} aria-hidden="true" />
          </span>
          <p className="mt-3 font-semibold text-slate-900">No leads here</p>
          <p className="mt-1 text-sm text-slate-500">New client inquiries will show up in this list.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              onOpen={(id) => {
                markRead(id);
                setOpenId(id);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- profile ---------- */

function ProfileTab({ dash }) {
  const { profile, updateProfile, setAcceptingClients } = dash;
  const [form, setForm] = useState({ ...profile, hourlyRate: String(profile.hourlyRate) });
  const [errors, setErrors] = useState({});
  const [saved, setSaved] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((err) => ({ ...err, [field]: undefined }));
    setSaved(false);
  };

  const submit = (e) => {
    e.preventDefault();
    try {
      updateProfile(form);
      setErrors({});
      setSaved(true);
    } catch (err) {
      setSaved(false);
      setErrors({ [err.field || "form"]: err.message });
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 shadow-sm">
        <div>
          <p className="font-semibold text-slate-900">Accepting new clients</p>
          <p className="text-sm text-slate-500">
            {profile.acceptingClients ? "Your profile shows as available." : "Your profile shows as full."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={profile.acceptingClients}
          aria-label="Accepting new clients"
          onClick={() => setAcceptingClients(!profile.acceptingClients)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${
            profile.acceptingClients ? "bg-brand" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
              profile.acceptingClients ? "left-7" : "left-1"
            }`}
          />
        </button>
      </div>

      <div className="space-y-4 rounded-3xl bg-white p-5 shadow-sm">
        <TextField
          variant="filled"
          id="cp-name"
          label="Name"
          autoComplete="name"
          value={form.name}
          onChange={update("name")}
          error={errors.name}
        />
        <TextField
          variant="filled"
          id="cp-headline"
          label="Headline"
          value={form.headline}
          onChange={update("headline")}
          error={errors.headline}
          help={`${form.headline.length}/80`}
        />
        <div>
          <label htmlFor="cp-bio" className="mb-1.5 block text-sm font-medium text-slate-900">
            Bio
          </label>
          <textarea
            id="cp-bio"
            rows={5}
            value={form.bio}
            onChange={update("bio")}
            aria-invalid={Boolean(errors.bio)}
            aria-describedby={errors.bio ? "cp-bio-error" : undefined}
            className={`w-full resize-none rounded-2xl border bg-lavender px-4 py-3 text-base text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 ${
              errors.bio ? "border-rose-400" : "border-transparent focus:border-brand"
            }`}
          />
          {errors.bio && (
            <p id="cp-bio-error" className="mt-1 px-2 text-xs text-rose-500">
              {errors.bio}
            </p>
          )}
        </div>
        <TextField
          variant="filled"
          id="cp-specialties"
          label="Specialties"
          value={form.specialties}
          onChange={update("specialties")}
          help="Separate with commas."
        />
        <TextField
          variant="filled"
          id="cp-location"
          label="Location"
          value={form.location}
          onChange={update("location")}
        />
        <TextField
          variant="filled"
          id="cp-rate"
          label="Hourly rate (USD)"
          type="number"
          inputMode="decimal"
          value={form.hourlyRate}
          onChange={update("hourlyRate")}
          error={errors.hourlyRate}
        />

        {errors.form && (
          <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {errors.form}
          </p>
        )}
        {saved && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
            Profile saved.
          </p>
        )}

        <button
          type="submit"
          className="flex h-14 w-full items-center justify-center rounded-full bg-brand font-semibold text-white shadow-lg shadow-brand/30 transition active:scale-95"
        >
          Save changes
        </button>
      </div>
    </form>
  );
}

/* ---------- page ---------- */

function DemoCoachDashboard() {
  const dash = useCoachDashboard();
  const [tab, setTab] = useState("leads");
  const [chatId, setChatId] = useState(null);
  const { user } = useAuth();
  const chatCoachId = apiEnabled && user?.coachId ? user.coachId : DEMO_COACH_ID;
  const { unreadTotal: unreadMessages } = useCoachConversations(chatCoachId);

  if (!dash.session) return <CoachGate onSignIn={dash.signIn} />;

  const { profile, leads, newCount, signOut } = dash;
  const TABS = [
    { key: "leads", label: "Leads", icon: Inbox, badge: newCount },
    { key: "messages", label: "Messages", icon: MessageSquare, badge: unreadMessages },
    { key: "schedule", label: "Schedule", icon: CalendarDays },
    { key: "growth", label: "Growth", icon: TrendingUp },
    { key: "profile", label: "Profile", icon: Pencil },
    { key: "credentials", label: "Credentials", icon: BadgeCheck },
    ];

  return (
    <div className="min-h-dvh px-5 pb-10 pt-4">
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">Coach dashboard</p>
          <h1 className="truncate text-2xl font-bold text-slate-900">Hi, {profile.name.split(" ")[0]}</h1>
        </div>
        <button
          type="button"
          onClick={signOut}
          aria-label="Sign out"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition active:scale-95"
        >
          <LogOut size={20} aria-hidden="true" />
        </button>
      </header>

      <section aria-label="Summary" className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-3xl bg-brand p-4 text-white shadow-lg shadow-brand/30">
          <p className="text-3xl font-bold">{newCount}</p>
          <p className="text-sm text-white/80">New leads</p>
        </div>
        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <p className="text-3xl font-bold text-slate-900">{leads.length}</p>
          <p className="text-sm text-slate-500">Total leads</p>
        </div>
      </section>

      <div role="tablist" aria-label="Dashboard sections" className="no-scrollbar mt-5 flex overflow-x-auto rounded-full bg-white p-1 shadow-sm">
        {TABS.map(({ key, label, icon: Icon, badge }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-[44px] flex-1 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition ${
              tab === key ? "bg-brand text-white" : "text-slate-600"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
            {badge > 0 && (
              <span
                className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  tab === key ? "bg-white text-brand" : "bg-rose-500 text-white"
                }`}
              >
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <main role="tabpanel" className="mt-5">
        {tab === "leads" ? (
          <LeadsTab dash={dash} />
        ) : tab === "messages" ? (
          <CoachMessages coachId={chatCoachId} openId={chatId} onOpen={setChatId} />
        ) : tab === "schedule" ? (
          apiEnabled && !user?.coachId ? (
            <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
              To manage your schedule, log in with the account an admin linked to your coach profile.
            </p>
          ) : (
            <CoachSchedule
              coachId={apiEnabled ? user.coachId : DEMO_COACH_ID}
              onMessage={(conversationId) => {
                setChatId(conversationId);
                setTab("messages");
              }}
            />
          )
        ) : tab === "growth" ? (
          <GrowthTab coachId={DEMO_COACH_ID} />
        ) : tab === "profile" ? (
          <ProfileTab dash={dash} />
        ) : (
          <CredentialsManager coachId={DEMO_COACH_ID} coachName={profile.name} />
        )}
      </main>
    </div>
  );
}

export default function CoachDashboard() {
  const { user } = useAuth();
  return apiEnabled && user?.coachId ? <LinkedCoachDashboard user={user} /> : <DemoCoachDashboard />;
}