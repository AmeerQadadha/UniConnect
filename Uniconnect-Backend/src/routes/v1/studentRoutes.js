import { Router } from "express";
import * as studentController from "../../controllers/studentController.js";
import { cvUpload } from "../../middlewares/cvUpload.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../constants/roles.js";
import { createCvBody, cvFileIdParams, patchCvFileBody, patchStudentBody } from "../../validations/schemas.js";

const r = Router();

r.use(userContextFromHeader, requireUserContext, requireActiveAccount, authorize(USER_ROLES.STUDENT));

r.get("/me", studentController.getMe);
r.patch("/me", validate({ body: patchStudentBody }), studentController.patchMe);
r.get("/internships/recommendations", studentController.getInternshipRecommendations);
r.post("/internships/recommendations/reanalyze", studentController.postReanalyzeInternshipRecommendations);
r.get("/cv", studentController.getCvList);
r.post("/cv", validate({ body: createCvBody }), studentController.postCv);
r.get("/cv/:id/file", validate({ params: cvFileIdParams }), studentController.getCvFile);
r.post("/cv/file", cvUpload.single("file"), studentController.postCvFile);
r.post("/cv/:id/analyze", validate({ params: cvFileIdParams }), studentController.postAnalyzeCv);
r.post("/cv/ai-notes", studentController.postCvAiNotes);
r.patch(
  "/cv/:id",
  validate({ params: cvFileIdParams, body: patchCvFileBody }),
  studentController.patchCv
);
r.delete("/cv/:id", validate({ params: cvFileIdParams }), studentController.deleteCv);

export { r as studentRouter };
