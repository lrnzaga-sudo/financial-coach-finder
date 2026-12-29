import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function RequireAdmin({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate to="/admin/login" replace state={{ from: pathname }} />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}