import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import type { AuthUser } from "../auth/api";

export default function RoleRoute({
  children,
  allow
}: {
  children: React.ReactElement;
  allow: AuthUser["role"][];
}) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" state={{ next: location.pathname }} replace />;
  if (!allow.includes(user.role)) return <Navigate to="/login" state={{ next: location.pathname }} replace />;
  return children;
}


