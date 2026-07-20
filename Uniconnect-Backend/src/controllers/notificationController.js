import * as notificationService from "../services/notificationService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function requireUser(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  return req.user;
}

export const getNotifications = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const data = await notificationService.listNotifications(user.id, { limit });
  return res.json({ data });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const count = await notificationService.getUnreadCount(user.id);
  return res.json({ count });
});

export const patchNotificationRead = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await notificationService.markNotificationRead(user.id, req.params.notificationId);
  return res.json(result);
});

export const patchAllRead = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await notificationService.markAllNotificationsRead(user.id);
  return res.json(result);
});
