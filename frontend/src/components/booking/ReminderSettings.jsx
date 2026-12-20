import { useState } from "react";
import { Bell } from "lucide-react";
import { useReminderPrefs } from "../../hooks/useReminders.js";

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-8 w-14 shrink-0 rounded-full transition ${checked ? "bg-brand" : "bg-slate-300"}`}
    >
      <span
        className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "left-7" : "left-1"}`}
      />
    </button>
  );
}

export default function ReminderSettings() {
  const { prefs, setPrefs } = useReminderPrefs();
  const [note, setNote] = useState("");

  const toggleBrowser = async () => {
    if (prefs.browser) return setPrefs({ browser: false });
    if (typeof Notification === "undefined") {
      return setNote("This browser doesn't support notifications.");
    }
    const result = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (result === "granted") {
      setPrefs({ browser: true });
      setNote("");
    } else {
      setNote("Notifications are blocked. Allow them in your browser settings to turn this on.");
    }
  };

  const rows = [
    { label: "24 hours before", checked: prefs["24h"], onChange: () => setPrefs({ "24h": !prefs["24h"] }) },
    { label: "1 hour before", checked: prefs["1h"], onChange: () => setPrefs({ "1h": !prefs["1h"] }) },
    { label: "Browser notifications", checked: prefs.browser, onChange: toggleBrowser },
  ];

  return (
    <section aria-labelledby="rem-title" className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Bell size={20} aria-hidden="true" />
        </span>
        <h2 id="rem-title" className="font-semibold text-slate-900">
          Session reminders
        </h2>
      </div>

      <ul className="mt-3 divide-y divide-slate-100">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-3 py-3">
            <span className="text-sm text-slate-700">{r.label}</span>
            <Switch checked={r.checked} onChange={r.onChange} label={r.label} />
          </li>
        ))}
      </ul>

      {note && (
        <p role="alert" className="mt-1 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {note}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-500">
        Banners and browser notifications appear while CoachFinder is open. Reminder emails will be sent once email
        delivery is connected.
      </p>
    </section>
  );
}