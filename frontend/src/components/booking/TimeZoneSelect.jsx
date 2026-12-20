import { useId, useMemo } from "react";
import { timeZoneOptions } from "../../lib/timezone.js";

export default function TimeZoneSelect({ value, onChange, label = "Time zone", help }) {
  const id = useId();
  const options = useMemo(() => timeZoneOptions([value]), [value]);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-900">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-2xl border border-transparent bg-lavender px-4 text-base text-slate-900 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/30"
      >
        {options.map((tz) => (
          <option key={tz} value={tz}>
            {tz.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      {help && <p className="mt-1 px-2 text-xs text-slate-500">{help}</p>}
    </div>
  );
}