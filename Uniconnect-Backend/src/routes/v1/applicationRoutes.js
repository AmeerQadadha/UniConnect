import { Router } from "express";
import * as applicationController from "../../controllers/applicationController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../constants/roles.js";
import {
  applicationIdParams,
  createApplicationBody,
  patchApplicationStatusBody,
  patchApplicationMessageBody,
  studentIdParams,
} from "../../validations/schemas.js";

const r = Router();

r.post(
  "/",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.STUDENT),
  validate({ body: createApplicationBody }),
  applicationController.postApplication
);
r.get(
  "/my",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.STUDENT),
  applicationController.getMy
);
r.get(
  "/company",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.ADMIN),
  applicationController.getCompany
);
r.patch(
  "/:id/message",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  validate({ params: applicationIdParams, body: patchApplicationMessageBody }),
  applicationController.patchMessage
);
r.get(
  "/company/applications/:id/cv/file",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ params: applicationIdParams }),
  applicationController.getCompanyApplicationCvFile
);
r.get(
  "/company/applications/:id",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ params: applicationIdParams }),
  applicationController.getCompanyApplicationDetails
);
r.get(
  "/company/students/:studentId",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ params: studentIdParams }),
  applicationController.getCompanyStudentProfile
);
r.patch(
  "/:id/status",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.STUDENT, USER_ROLES.COMPANY),
  validate({ params: applicationIdParams, body: patchApplicationStatusBody }),
  applicationController.patchStatus
);

export { r as applicationRouter };
