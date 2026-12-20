import { Navigate, useLocation } from "react-router-dom";
import { ShieldOff } from "lucide-react";
import { useAuth } from "../hooks/useAuth.js";
import { loginPath } from "../lib/nav.js";
import EmptyState from "./EmptyState.jsx";

/** UI gate only. The backend must check the admin role on every admin request. */
export default function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="px-5 pt-16">
        <EmptyState
          icon={ShieldOff}
          title="Admins only"
          message="Your account doesn't have access to this area."
          actionLabel="Back to home"
          actionTo="/"
        />
      </div>
    );
  }

  return children;
}