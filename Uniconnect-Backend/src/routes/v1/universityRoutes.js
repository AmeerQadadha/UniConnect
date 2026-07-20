import { Router } from "express";
import * as universityController from "../../controllers/universityController.js";

const r = Router();

r.get("/", universityController.getList);

export { r as universityRouter };
