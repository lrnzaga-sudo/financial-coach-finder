import { Sparkles } from "lucide-react";

export default function FeaturedBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ${className}`}
    >
      <Sparkles size={12} aria-hidden="true" />
      Featured
    </span>
  );
}