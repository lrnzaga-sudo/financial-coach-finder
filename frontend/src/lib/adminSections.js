import { BadgeCheck, ClipboardList, Flag, History, LayoutDashboard, Mail, Star, Users } from "lucide-react";

export const ADMIN_TABS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/applications", label: "Applications", icon: ClipboardList, countKey: "applications" },
  { to: "/admin/credentials", label: "Credentials", icon: BadgeCheck, countKey: "credentials" },
  { to: "/admin/reports", label: "Reports", icon: Flag, countKey: "reports", apiOnly: true },
];

export const ADMIN_MORE = [
  { to: "/admin/reviews", label: "Reviews", icon: Star, apiOnly: true },
  { to: "/admin/coaches", label: "Coaches", icon: Users, apiOnly: true },
  { to: "/admin/activity", label: "Activity", icon: History },
  { to: "/admin/outbox", label: "Outbox", icon: Mail },
];