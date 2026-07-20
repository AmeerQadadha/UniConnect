import { Navigate } from "react-router-dom";
import { useAuthSession } from "../../shared/hooks/useAuthSession";

export function RoleRoute({ allowedRoles, children }) {
  const { role } = useAuthSession();
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
}
