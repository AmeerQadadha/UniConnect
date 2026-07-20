import { Router } from "express";
import * as internshipController from "../../controllers/internshipController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../constants/roles.js";
import {
  createInternshipBody,
  internshipIdParams,
  listInternshipsQuery,
  patchInternshipBody,
} from "../../validations/schemas.js";

const r = Router();

r.get(
  "/",
  validate({ query: listInternshipsQuery }),
  internshipController.getInternships
);
r.get("/:id", validate({ params: internshipIdParams }), internshipController.getInternship);
r.post(
  "/",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ body: createInternshipBody }),
  internshipController.postInternship
);
r.patch(
  "/:id",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ params: internshipIdParams, body: patchInternshipBody }),
  internshipController.patchInternship
);
r.delete(
  "/:id",
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.COMPANY),
  validate({ params: internshipIdParams }),
  internshipController.deleteInternship
);

export { r as internshipRouter };
