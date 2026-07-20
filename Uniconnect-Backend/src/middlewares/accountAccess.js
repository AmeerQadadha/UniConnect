import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function isCoordinatorRole(role) {
  return (
    role === USER_ROLES.UNIVERSITY_COORDINATOR ||
    role === USER_ROLES.INTERNSHIP_COORDINATOR ||
    role === USER_ROLES.COMPANY
  );
}

export function getUserAccessState(user) {
  if (!user) return "ANONYMOUS";
  if (user.accountLocked) return "LOCKED";
  if (isCoordinatorRole(user.role) && user.approvalStatus !== "APPROVED") return "PENDING_APPROVAL";
  return "ACTIVE";
}

export const requireActiveAccount = asyncHandler((req, _res, next) => {
  const state = getUserAccessState(req.user);
  if (state === "LOCKED") {
    throw new AppError(403, "ACCOUNT_LOCKED", req.user?.accountLockReason || "Your account is locked by admin.");
  }
  if (state === "PENDING_APPROVAL") {
    throw new AppError(403, "ACCOUNT_NOT_APPROVED", "Your account is pending admin approval.");
  }
  next();
});
