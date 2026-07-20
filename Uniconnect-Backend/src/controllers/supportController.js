import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import * as supportService from "../services/supportService.js";

function requireUser(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  return req.user;
}

export const postSupportRequest = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  await supportService.submitSupportRequest(user, {
    subject: req.body.subject,
    message: req.body.message,
  });
  return res.status(201).json({ ok: true });
});
