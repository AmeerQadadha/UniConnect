import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import { ROLE_ROUTES } from "../../config/roles";

const ROLE_KEY = "uniConnectUserRole";
const EMAIL_KEY = "uniConnectUserEmail";
const NAME_KEY = "uniConnectUserName";

/**
 * Session derived from localStorage (demo auth). Re-evaluates on navigation so
 * post-login redirects pick up the new role.
 */
export function useAuthSession() {
  const location = useLocation();
  return useMemo(() => {
    const role = localStorage.getItem(ROLE_KEY);
    const email = localStorage.getItem(EMAIL_KEY);
    const name = localStorage.getItem(NAME_KEY);
    const approvalStatus = localStorage.getItem("uniConnectApprovalStatus") || "APPROVED";
    const accountLocked = localStorage.getItem("uniConnectAccountLocked") === "1";
    const accountLockReason = localStorage.getItem("uniConnectAccountLockReason");
    const mustChangePassword = localStorage.getItem("uniConnectMustChangePassword") === "1";
    const profileIncomplete = localStorage.getItem("uniConnectProfileIncomplete") === "1";
    const hasDashboard = Boolean(role && ROLE_ROUTES[role]);
    const requiresAdminApproval = role === "uniCoordinator" || role === "internCoordinator" || role === "company";
    const isRestricted = Boolean(role) && (accountLocked || (requiresAdminApproval && approvalStatus !== "APPROVED"));
    const needsOnboarding = role === "student" && (mustChangePassword || profileIncomplete);
    return {
      role,
      email,
      name,
      approvalStatus,
      accountLocked,
      accountLockReason,
      mustChangePassword,
      profileIncomplete,
      needsOnboarding,
      isRestricted,
      isAuthenticated: hasDashboard
    };
  }, [location.pathname, location.key]);
}
