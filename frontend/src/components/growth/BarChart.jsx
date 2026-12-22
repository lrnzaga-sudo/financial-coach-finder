import { formatDateKey } from "../../lib/timezone.js";

const short = (key) => formatDateKey(key).replace(/, \d{4}$/, "");

export default function BarChart({ data, label, format = (n) => String(n) }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  const peak = data.reduce((p, d) => (d.value > p.value ? d : p), data[0] ?? { value: 0, key: "" });

  return (
    <figure>
      <div
        role="img"
        aria-label={`${label} per day. Total ${format(total)}. Peak ${format(peak.value)}${
          peak.key ? ` on ${short(peak.key)}` : ""
        }.`}
        className="flex h-32 items-end gap-px"
      >
        {data.map((d) => (
          <div
            key={d.key}
            title={`${short(d.key)}: ${format(d.value)}`}
            style={{ height: `${d.value > 0 ? Math.max((d.value / max) * 100, 4) : 1}%` }}
            className={`flex-1 rounded-t-sm ${d.value > 0 ? "bg-brand" : "bg-slate-200"}`}
          />
        ))}
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-slate-500">
        <span>{data[0] ? short(data[0].key) : ""}</span>
        <span>{data.length ? short(data[data.length - 1].key) : ""}</span>
      </figcaption>
    </figure>
  );
}