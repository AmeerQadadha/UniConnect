import { Navigate } from "react-router-dom";
import { ROLE_ROUTES } from "../../config/roles";
import { useAuthSession } from "../../shared/hooks/useAuthSession";

/** Auth pages: redirect signed-in users to their dashboard. */
export function GuestRoute({ children }) {
  const { role, isAuthenticated } = useAuthSession();
  if (isAuthenticated && role && ROLE_ROUTES[role]) {
    return <Navigate to={ROLE_ROUTES[role]} replace />;
  }
  return children;
}
