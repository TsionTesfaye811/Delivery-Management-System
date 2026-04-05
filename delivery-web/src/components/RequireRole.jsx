import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Protects routes by authentication and optional role match.
 * - If not logged in → redirects to loginPath with ?next=
 * - If role mismatch → redirects to fallbackPath
 */
export default function RequireRole({ children, role, loginPath = "/login", fallbackPath = "/" }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const next = location.pathname + location.search;
    return <Navigate to={`${loginPath}?next=${encodeURIComponent(next)}`} replace />;
  }

  if (role && user?.role !== role) {
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
}

