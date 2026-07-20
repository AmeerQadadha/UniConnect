import { Router } from "express";
import * as companyController from "../../controllers/companyController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../constants/roles.js";
import { companyIdParams, patchCompanyBody } from "../../validations/schemas.js";

const r = Router();

r.get(
  "/:companyId/public/internships",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(
    USER_ROLES.STUDENT,
    USER_ROLES.COMPANY,
    USER_ROLES.UNIVERSITY_COORDINATOR,
    USER_ROLES.INTERNSHIP_COORDINATOR
  ),
  validate({ params: companyIdParams }),
  companyController.getPublicInternships
);

r.get(
  "/:companyId/public",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(
    USER_ROLES.STUDENT,
    USER_ROLES.COMPANY,
    USER_ROLES.UNIVERSITY_COORDINATOR,
    USER_ROLES.INTERNSHIP_COORDINATOR
  ),
  validate({ params: companyIdParams }),
  companyController.getPublicById
);

r.use(userContextFromHeader, requireUserContext, requireActiveAccount, authorize(USER_ROLES.COMPANY));

r.get("/me", companyController.getMe);
r.patch("/me", validate({ body: patchCompanyBody }), companyController.patchMe);

export { r as companyRouter };
