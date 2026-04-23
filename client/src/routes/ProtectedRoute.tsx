import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export default function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ next: location.pathname }} replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/login" state={{ next: location.pathname }} replace />;
  }

  return children;
}


