import { Router } from "express";
import * as supportController from "../../controllers/supportController.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { supportRequestBody } from "../../validations/schemas.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext, requireActiveAccount);
r.post("/contact", validate({ body: supportRequestBody }), supportController.postSupportRequest);

export { r as supportRouter };
