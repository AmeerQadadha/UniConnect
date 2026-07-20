import { Router } from "express";
import multer from "multer";
import * as coordinatorRecommendationController from "../../controllers/coordinatorRecommendationController.js";
import * as coordinatorController from "../../controllers/coordinatorController.js";
import * as studentController from "../../controllers/studentController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { USER_ROLES } from "../../constants/roles.js";
import { validate } from "../../middlewares/validate.js";
import { browseCompaniesQuery, companyIdParams, patchCoordinatorProfileBody, studentIdParams } from "../../validations/schemas.js";

const r = Router();

const cvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = (file.originalname || "").toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();
    const ok =
      /\.(pdf|doc|docx)$/i.test(name) ||
      mime === "application/pdf" ||
      mime === "application/msword" ||
      mime.includes("wordprocessingml") ||
      mime.includes("officedocument");
    if (ok) return cb(null, true);
    cb(new Error("Only PDF, DOC, or DOCX files are allowed"));
  },
});

r.use(
  userContextFromHeader,
  requireUserContext,
  requireActiveAccount,
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR)
);

r.get("/students", studentController.listByCoordinatorUniversity);
r.get(
  "/students/:studentId",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ params: studentIdParams }),
  studentController.getStudentByCoordinatorUniversity
);
r.get("/me", coordinatorController.getMe);
r.patch("/me", validate({ body: patchCoordinatorProfileBody }), coordinatorController.patchMe);

r.get(
  "/companies/browse",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ query: browseCompaniesQuery }),
  coordinatorRecommendationController.browseCompanies
);

r.post(
  "/companies/:companyId/recommend-students",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ params: companyIdParams }),
  cvUpload.any(),
  coordinatorRecommendationController.postRecommendStudents
);

export { r as coordinatorRouter };
