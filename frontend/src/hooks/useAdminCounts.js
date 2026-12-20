import { useApplications } from "./useApplications.js";
import { useAdminCredentials } from "./useCredentials.js";

/** Pending work per admin section, for the nav badges and the overview. */
export function useAdminCounts() {
  const { counts: applications } = useApplications();
  const { counts: credentials } = useAdminCredentials();
  return { applications: applications.pending, credentials: credentials.pending };
}