import * as adminService from "../services/adminService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function requireAdmin(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  adminService.assertAdminRole(req.user);
  return req.user;
}

export const getDashboardStats = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const data = await adminService.getDashboardStats();
  return res.json(data);
});

export const getUsers = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const data = await adminService.listUsers();
  return res.json({ data });
});

export const getPendingCoordinatorRequests = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const data = await adminService.listPendingCoordinatorRequests();
  return res.json({ data });
});

export const postApproveCoordinatorRequest = asyncHandler(async (req, res) => {
  const admin = requireAdmin(req);
  const row = await adminService.approveCoordinatorRequest(req.params.userId, admin.id);
  return res.json(row);
});

export const postRejectCoordinatorRequest = asyncHandler(async (req, res) => {
  const admin = requireAdmin(req);
  const row = await adminService.rejectCoordinatorRequest(req.params.userId, admin.id, req.body?.reason);
  return res.json(row);
});

export const postLockUser = asyncHandler(async (req, res) => {
  const admin = requireAdmin(req);
  const row = await adminService.lockUserAccount(req.params.userId, admin.id, req.body?.reason);
  return res.json(row);
});

export const postUnlockUser = asyncHandler(async (req, res) => {
  requireAdmin(req);
  const row = await adminService.unlockUserAccount(req.params.userId);
  return res.json(row);
});

export const deleteUser = asyncHandler(async (req, res) => {
  const admin = requireAdmin(req);
  const row = await adminService.deleteUserAccount(req.params.userId, admin.id);
  return res.json(row);
});
