const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const monthYearFmt = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

export const formatDate = (iso) => dateFmt.format(new Date(iso));
export const formatDateTime = (iso) => `${dateFmt.format(new Date(iso))}, ${timeFmt.format(new Date(iso))}`;
export const formatMonthYear = (iso) => monthYearFmt.format(new Date(iso));

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";
