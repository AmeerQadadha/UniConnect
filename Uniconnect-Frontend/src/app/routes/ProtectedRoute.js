import { Navigate, useLocation } from "react-router-dom";
import { useAuthSession } from "../../shared/hooks/useAuthSession";

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthSession();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}
