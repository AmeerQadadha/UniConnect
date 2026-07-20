import { Router } from "express";
import * as accountAccessController from "../../controllers/accountAccessController.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext);

r.get("/me", accountAccessController.getMeAccessState);

export { r as accountAccessRouter };
