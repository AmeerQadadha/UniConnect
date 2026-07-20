import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Role check after `req.user` is set (v1: `userContextFromHeader` + `requireUserContext`).
 * For v2 with JWT, chain after `authenticate` instead.
 * @param  {...string} allowedRoles
 */
export function authorize(...allowedRoles) {
  return asyncHandler((req, _res, next) => {
    if (!("user" in req) || !req.user) {
      throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required (users.id) for this route in v1");
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(403, "FORBIDDEN", "Insufficient role");
    }
    next();
  });
}
