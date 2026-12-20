import { useSyncExternalStore } from "react";
import * as svc from "../services/coachDashboardService.js";

export function useCoachDashboard() {
  const state = useSyncExternalStore(svc.subscribe, svc.getSnapshot, svc.getSnapshot);
  return {
    session: state.session,
    profile: state.profile,
    leads: state.leads,
    newCount: state.leads.filter((l) => l.status === "new").length,
    signIn: svc.signIn,
    signOut: svc.signOut,
    updateProfile: svc.updateProfile,
    setAcceptingClients: svc.setAcceptingClients,
    markRead: svc.markRead,
    sendReply: svc.sendReply,
    resolveLead: svc.resolveLead,
    reopenLead: svc.reopenLead,
  };
}