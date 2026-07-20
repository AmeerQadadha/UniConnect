import { Router } from "express";
import * as adminController from "../../controllers/adminController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { USER_ROLES } from "../../constants/roles.js";
import { validate } from "../../middlewares/validate.js";
import { lockUserBody, rejectCoordinatorRequestBody, userIdParams } from "../../validations/schemas.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext, authorize(USER_ROLES.ADMIN));

r.get("/dashboard", adminController.getDashboardStats);
r.get("/users", adminController.getUsers);
r.get("/requests", adminController.getPendingCoordinatorRequests);
r.post("/requests/:userId/approve", validate({ params: userIdParams }), adminController.postApproveCoordinatorRequest);
r.post(
  "/requests/:userId/reject",
  validate({ params: userIdParams, body: rejectCoordinatorRequestBody }),
  adminController.postRejectCoordinatorRequest
);
r.post("/users/:userId/lock", validate({ params: userIdParams, body: lockUserBody }), adminController.postLockUser);
r.post("/users/:userId/unlock", validate({ params: userIdParams }), adminController.postUnlockUser);
r.delete("/users/:userId", validate({ params: userIdParams }), adminController.deleteUser);

export { r as adminRouter };
