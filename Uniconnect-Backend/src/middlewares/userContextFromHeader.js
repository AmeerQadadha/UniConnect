import { AppError } from "../utils/AppError.js";
import { getUserContextByUserId } from "../services/userContextService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const HEADER = "x-user-id";

/**
 * v1: loads `req.user` from the `X-User-Id` header (a `users.id` UUID) — no password/JWT.
 * If the header is absent, `req.user` is left unset.
 * (When v2 enables JWT, use `authenticate` from `auth.js` and skip this for protected routes.)
 */
export const userContextFromHeader = asyncHandler(async (req, _res, next) => {
  const raw = req.headers[HEADER];
  if (raw == null || String(raw).trim() === "") {
    req.user = undefined;
    return next();
  }
  const id = String(raw).trim();
  const ctx = await getUserContextByUserId(id);
  if (!ctx) {
    throw new AppError(400, "USER_NOT_FOUND", "No user matches X-User-Id");
  }
  req.user = ctx;
  next();
});

/**
 * v1: requires that `userContextFromHeader` already ran and a valid `X-User-Id` was provided.
 * Returns 400 (not 401) so this is not confused with later JWT-based auth.
 */
export const requireUserContext = asyncHandler((req, _res, next) => {
  if (!("user" in req) || !req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "Send X-User-Id (users table UUID) to act as that user in API v1");
  }
  next();
});
