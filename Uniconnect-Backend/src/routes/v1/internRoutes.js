import { Router } from "express";
import multer from "multer";
import * as internController from "../../controllers/internController.js";
import { authorize } from "../../middlewares/authorize.js";
import { requireActiveAccount } from "../../middlewares/accountAccess.js";
import { requireUserContext, userContextFromHeader } from "../../middlewares/userContextFromHeader.js";
import { validate } from "../../middlewares/validate.js";
import { USER_ROLES } from "../../constants/roles.js";
import { patchProgressNotesBody, placementIdParams, closeAssignmentSubmissionsBody, updateAssignmentsBody, setPlacementUniMarkBody, progressReportPlacementParams, progressReportNumberParams, setProgressReportBody } from "../../validations/schemas.js";

const r = Router();
const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = String(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    const isPdf = name.endsWith(".pdf") || mime.includes("pdf");
    if (!isPdf) return cb(new Error("Only PDF files are allowed"));
    cb(null, true);
  },
});

const ritajProofUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const name = String(file.originalname || "").toLowerCase();
    const mime = String(file.mimetype || "").toLowerCase();
    const isPdf = name.endsWith(".pdf") || mime.includes("pdf");
    const isImage = mime.startsWith("image/") || /\.(png|jpe?g|gif|webp)$/.test(name);
    if (!isPdf && !isImage) return cb(new Error("Only PDF or image files are allowed"));
    cb(null, true);
  },
});

r.use(userContextFromHeader, requireUserContext, requireActiveAccount);

r.get("/my-placement", authorize(USER_ROLES.STUDENT), internController.getMyPlacement);

r.get("/active-check", authorize(USER_ROLES.STUDENT), internController.checkActiveInternship);

r.get("/my-internship-history", authorize(USER_ROLES.STUDENT), internController.getMyInternshipHistory);

r.get("/coordinator/placements", authorize(USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.UNIVERSITY_COORDINATOR), internController.getCoordinatorPlacements);

r.get("/coordinator/submissions", authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY), internController.getUniCoordinatorSubmissions);

r.post(
  "/coordinator/assignments",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY),
  pdfUpload.single("file"),
  internController.postUniversityWideAssignment
);

r.post(
  "/coordinator/assignments/close-submissions",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY),
  validate({ body: closeAssignmentSubmissionsBody }),
  internController.postCloseAssignmentSubmissions
);

r.post(
  "/coordinator/assignments/delete",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY),
  validate({ body: closeAssignmentSubmissionsBody }),
  internController.postDeleteAssignments
);

r.patch(
  "/coordinator/assignments",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY),
  validate({ body: updateAssignmentsBody }),
  internController.postUpdateAssignments
);

r.get(
  "/coordinator/attendance",
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  internController.getCompanyCoordinatorAttendance
);

r.post(
  "/coordinator/attendance",
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  pdfUpload.single("file"),
  internController.postCompanyWideAttendance
);

r.patch(
  "/coordinator/attendance/:recordId",
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  internController.patchCompanyAttendanceRecord
);

r.post(
  "/coordinator/progress-reports/:reportNumber/mark-all",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ params: progressReportNumberParams, body: setProgressReportBody }),
  internController.postMarkAllProgressReports
);

r.get("/coordinator", authorize(USER_ROLES.COMPANY), internController.getCompanyCoordinators);
r.post("/coordinator", authorize(USER_ROLES.COMPANY), internController.postCompanyCoordinator);

r.get("/documents/:documentId/file", authorize(USER_ROLES.STUDENT, USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.UNIVERSITY_COORDINATOR), internController.getInternDocumentFile);

r.get("/:placementId/attendance", authorize(USER_ROLES.STUDENT, USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.UNIVERSITY_COORDINATOR), internController.getPlacementAttendance);
r.post("/:placementId/attendance", authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR), pdfUpload.single("file"), internController.postPlacementAttendance);

r.patch(
  "/:placementId/progress-notes",
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  validate({ params: placementIdParams, body: patchProgressNotesBody }),
  internController.patchPlacementProgressNotes
);

r.patch(
  "/:placementId/complete",
  authorize(USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR),
  validate({ params: placementIdParams }),
  internController.patchCompletePlacement
);

r.patch(
  "/:placementId/uni-mark",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ params: placementIdParams, body: setPlacementUniMarkBody }),
  internController.patchPlacementUniMark
);

r.get("/:placementId/assignments", authorize(USER_ROLES.STUDENT, USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.UNIVERSITY_COORDINATOR), internController.getPlacementAssignments);
r.post("/:placementId/assignments", authorize(USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY), pdfUpload.single("file"), internController.postPlacementAssignment);

r.post("/assignments/:assignmentId/submission", authorize(USER_ROLES.STUDENT), pdfUpload.single("file"), internController.postAssignmentSubmission);

r.post(
  "/:placementId/ritaj-proof",
  authorize(USER_ROLES.STUDENT),
  ritajProofUpload.single("file"),
  internController.postRitajProof
);

r.patch(
  "/:placementId/progress-reports/:reportNumber",
  authorize(USER_ROLES.UNIVERSITY_COORDINATOR),
  validate({ params: progressReportPlacementParams, body: setProgressReportBody }),
  internController.patchPlacementProgressReport
);

export { r as internRouter };
