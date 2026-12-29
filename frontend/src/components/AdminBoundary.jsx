import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

/** Keeps a signed-in admin inside /admin. */
export default function AdminBoundary({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (user?.role === "admin" && !/^\/admin(\/|$)/.test(pathname)) return <Navigate to="/admin" replace />;
  return children;
}