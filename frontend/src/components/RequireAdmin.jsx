import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth.js";

export default function RequireAdmin({ children }) {
  const { user, logOut } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate to="/admin/login" replace state={{ from: pathname }} />;
  if (user.role !== "admin") return <Navigate to="/" replace />;

  return (
    <>
      <div className="flex justify-end px-5 pt-3">
        <button type="button" onClick={logOut} className="min-h-[44px] text-sm font-semibold text-rose-600">
          Log out
        </button>
      </div>
      {children}
    </>
  );
}