import { USER_ROLES } from "../constants/roles.js";
import * as coordinatorService from "../services/coordinatorService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function assertCoordinatorContext(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (
    req.user.role !== USER_ROLES.UNIVERSITY_COORDINATOR &&
    req.user.role !== USER_ROLES.INTERNSHIP_COORDINATOR
  ) {
    throw new AppError(403, "FORBIDDEN", "Coordinator context required");
  }
  return req.user.id;
}

export const getMe = asyncHandler(async (req, res) => {
  const userId = assertCoordinatorContext(req);
  const row = await coordinatorService.getCoordinatorProfileByUserId(userId);
  return res.json(row);
});

export const patchMe = asyncHandler(async (req, res) => {
  const userId = assertCoordinatorContext(req);
  const row = await coordinatorService.updateCoordinatorProfileByUserId(userId, {
    displayName: req.body?.displayName,
    profileImage: req.body?.profileImage,
  });
  return res.json(row);
});
