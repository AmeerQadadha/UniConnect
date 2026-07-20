import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/tokens.js";

/**
 * @typedef {Object} AuthedUser
 * @property {string} id
 * @property {string} role
 * @property {string} [studentId]
 * @property {string} [companyId]
 * @property {string} [universityId]
 */

/**
 * **v2+ — JWT Bearer authentication.** (Not used on API routes in v1; v1 uses `X-User-Id` via `userContextFromHeader.js`.) `authenticate` and `verifyToken` stay available for when you re-enable protected routes.
 */
export const authenticate = asyncHandler((req, _res, next) => {
  const h = req.headers.authorization;
  if (!h || !h.startsWith("Bearer ")) {
    throw new AppError(401, "UNAUTHORIZED", "Missing or invalid Authorization header");
  }
  const token = h.slice(7).trim();
  if (!token) {
    throw new AppError(401, "UNAUTHORIZED", "Missing token");
  }
  try {
    const payload = verifyToken(token);
    if (!payload.sub || !payload.role) {
      throw new AppError(401, "UNAUTHORIZED", "Invalid token payload");
    }
    /** @type {import('express').Request & { user: AuthedUser }} */
    const r = req;
    r.user = {
      id: payload.sub,
      role: payload.role,
      studentId: payload.studentId,
      companyId: payload.companyId,
      universityId: payload.universityId,
    };
    next();
  } catch {
    throw new AppError(401, "UNAUTHORIZED", "Invalid or expired token");
  }
});
