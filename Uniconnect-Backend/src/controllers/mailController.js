import * as mailService from "../services/mailService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function requireUser(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  return req.user;
}

export const getRecipients = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const data = await mailService.listRecipients(user);
  return res.json({ data });
});

export const getMessages = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const folder = String(req.query.folder || "inbox");
  const data = await mailService.listMessages(user, folder);
  return res.json({ data });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const count = await mailService.getUnreadCount(user);
  return res.json({ count });
});

export const getMessage = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const message = await mailService.getMessage(user, req.params.messageId);
  return res.json(message);
});

export const postMessage = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await mailService.sendMessage(user, {
    recipientUserId: req.body.recipientUserId,
    subject: req.body.subject,
    body: req.body.body,
  });
  return res.status(201).json(result);
});

export const patchMessageRead = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await mailService.markMessageRead(user, req.params.messageId);
  return res.json(result);
});

export const patchMessageStar = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await mailService.toggleMessageStar(user, req.params.messageId);
  return res.json(result);
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await mailService.trashMessage(user, req.params.messageId);
  return res.json(result);
});

export const patchMessageRestore = asyncHandler(async (req, res) => {
  const user = requireUser(req);
  const result = await mailService.restoreMessage(user, req.params.messageId);
  return res.json(result);
});
