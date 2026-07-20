import { USER_ROLES } from "../constants/roles.js";
import * as internService from "../services/internService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getMyPlacement = asyncHandler(async (req, res) => {
  if (!req.user || !req.user.studentId) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  const placement = await internService.getActivePlacement(req.user.studentId);
  if (!placement) return res.json({ placement: null, attendance: [], assignments: [] });
  const attendance = await internService.getPlacementAttendance(placement.id);
  const assignments = await internService.getPlacementAssignments(placement.id, req.user.studentId);
  return res.json({ placement, attendance, assignments });
});

export const getCoordinatorPlacements = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  let placements;
  if (req.user.role === USER_ROLES.INTERNSHIP_COORDINATOR) {
    placements = await internService.getPlacementsForCompanyCoordinator(req.user.id);
  } else if (req.user.role === USER_ROLES.UNIVERSITY_COORDINATOR) {
    placements = await internService.getPlacementsForUniCoordinator(req.user.id);
  } else {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  return res.json({ data: placements });
});

export const getUniCoordinatorSubmissions = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  let list;
  if (req.user.role === USER_ROLES.UNIVERSITY_COORDINATOR) {
    list = await internService.getAssignmentOverviewForUniCoordinator(req.user.id);
  } else if ([USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(req.user.role)) {
    list = await internService.getAssignmentOverviewForCompanyCoordinator(req.user.id);
  } else {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  return res.json({ data: list });
});

export const postCloseAssignmentSubmissions = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (
    ![USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(
      req.user.role
    )
  ) {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  const result = await internService.closeAssignmentSubmissions(req.body?.assignmentIds, req.user);
  return res.json(result);
});

export const postDeleteAssignments = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (
    ![USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(
      req.user.role
    )
  ) {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  const result = await internService.deleteAssignments(req.body?.assignmentIds, req.user);
  return res.json(result);
});

export const postUpdateAssignments = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (
    ![USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(
      req.user.role
    )
  ) {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  const result = await internService.updateAssignments(req.body?.assignmentIds, req.user, {
    title: req.body?.title,
    details: req.body?.details,
    dueDate: req.body?.dueDate,
  });
  return res.json(result);
});

export const postUniversityWideAssignment = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (req.user.role === USER_ROLES.UNIVERSITY_COORDINATOR) {
    const result = await internService.createUniversityWideAssignments(
      req.user.id,
      req.user,
      {
        title: req.body?.title,
        details: req.body?.details,
        dueDate: req.body?.dueDate,
      },
      req.file
    );
    return res.status(201).json(result);
  }
  if ([USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(req.user.role)) {
    const rawIds = req.body?.placementIds;
    const placementIds = Array.isArray(rawIds) ? rawIds : rawIds ? [rawIds] : [];
    const result = await internService.createCompanyWideAssignments(
      req.user.id,
      req.user,
      {
        title: req.body?.title,
        details: req.body?.details,
        dueDate: req.body?.dueDate,
        placementIds,
      },
      req.file
    );
    return res.status(201).json(result);
  }
  throw new AppError(403, "FORBIDDEN", "Coordinator only");
});

export const getPlacementAttendance = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  await internService.assertPlacementAccess(req.params.placementId, req.user);
  const list = await internService.getPlacementAttendance(req.params.placementId);
  return res.json({ data: list });
});

export const postPlacementAttendance = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(req.user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  await internService.assertPlacementAccess(req.params.placementId, req.user);
  const row = await internService.createAttendanceRecord(
    req.params.placementId,
    { id: req.user.id, role: req.user.role },
    {
      attendanceDate: req.body?.attendanceDate,
      status: req.body?.status,
      notes: req.body?.notes,
    },
    req.file
  );
  return res.status(201).json(row);
});

export const getCompanyCoordinatorAttendance = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(req.user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  const list = await internService.getAttendanceForCompanyCoordinator(req.user.id);
  return res.json({ data: list });
});

export const postCompanyWideAttendance = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(req.user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  const result = await internService.createCompanyWideAttendance(
    req.user.id,
    { id: req.user.id, role: req.user.role },
    {
      attendanceDate: req.body?.attendanceDate,
      status: req.body?.status,
      notes: req.body?.notes,
      placementIds: req.body?.placementIds,
    },
    req.file
  );
  return res.status(201).json(result);
});

export const patchCompanyAttendanceRecord = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(req.user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  const row = await internService.updateAttendanceRecord(
    req.params.recordId,
    { id: req.user.id, role: req.user.role },
    {
      status: req.body?.status,
      notes: req.body?.notes,
      attendanceDate: req.body?.attendanceDate,
    }
  );
  return res.json(row);
});

export const getPlacementAssignments = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const ctx = await internService.assertPlacementAccess(req.params.placementId, req.user);
  const studentId = req.user.role === USER_ROLES.STUDENT ? req.user.studentId : ctx.student_id;
  const list = await internService.getPlacementAssignments(req.params.placementId, studentId || null);
  return res.json({ data: list });
});

export const postPlacementAssignment = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (
    ![USER_ROLES.UNIVERSITY_COORDINATOR, USER_ROLES.INTERNSHIP_COORDINATOR, USER_ROLES.COMPANY].includes(
      req.user.role
    )
  ) {
    throw new AppError(403, "FORBIDDEN", "Coordinator only");
  }
  await internService.assertPlacementAccess(req.params.placementId, req.user);
  const row = await internService.createAssignment(
    req.params.placementId,
    { id: req.user.id, role: req.user.role },
    {
      title: req.body?.title,
      details: req.body?.details,
      dueDate: req.body?.dueDate,
    },
    req.file
  );
  return res.status(201).json(row);
});

export const patchPlacementProgressNotes = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const row = await internService.updatePlacementProgressNotes(
    req.params.placementId,
    req.user,
    req.body.progressNotes
  );
  return res.json(row);
});

export const patchCompletePlacement = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const row = await internService.completePlacement(req.params.placementId, req.user);
  return res.json(row);
});

export const patchPlacementUniMark = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const row = await internService.setPlacementUniMark(req.params.placementId, req.user, {
    mark: req.body?.mark,
    notes: req.body?.notes,
  });
  return res.json(row);
});

export const getMyInternshipHistory = asyncHandler(async (req, res) => {
  if (!req.user?.studentId) throw new AppError(403, "FORBIDDEN", "Student only");
  const list = await internService.getStudentInternshipHistory(req.user.studentId);
  return res.json({ data: list });
});

export const postAssignmentSubmission = asyncHandler(async (req, res) => {
  if (!req.user || !req.user.studentId || req.user.role !== USER_ROLES.STUDENT) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  const row = await internService.submitAssignment(
    req.params.assignmentId,
    req.user.studentId,
    { id: req.user.id, role: req.user.role },
    { notes: req.body?.notes },
    req.file
  );
  return res.status(201).json(row);
});

export const postRitajProof = asyncHandler(async (req, res) => {
  if (!req.user || !req.user.studentId || req.user.role !== USER_ROLES.STUDENT) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  await internService.assertPlacementAccess(req.params.placementId, req.user);
  const row = await internService.submitRitajProof(
    req.params.placementId,
    req.user.studentId,
    { id: req.user.id, role: req.user.role },
    req.file
  );
  return res.status(201).json(row);
});

export const patchPlacementProgressReport = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const row = await internService.setPlacementProgressReport(
    req.params.placementId,
    req.user,
    Number(req.params.reportNumber),
    Boolean(req.body.submitted)
  );
  return res.json(row);
});

export const postMarkAllProgressReports = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  if (req.user.role !== USER_ROLES.UNIVERSITY_COORDINATOR) {
    throw new AppError(403, "FORBIDDEN", "University coordinator only");
  }
  const result = await internService.setProgressReportForAllActivePlacements(
    req.user.id,
    Number(req.params.reportNumber),
    Boolean(req.body.submitted)
  );
  return res.json(result);
});

export const getInternDocumentFile = asyncHandler(async (req, res) => {
  if (!req.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "Auth required");
  const doc = await internService.getInternDocumentForUser(req.params.documentId, req.user);
  res.setHeader("Content-Type", doc.mime_type || "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${String(doc.file_name || "document.pdf").replace(/"/g, "")}"`
  );
  return res.send(doc.file_data);
});

export const postCompanyCoordinator = asyncHandler(async (req, res) => {
  if (!req.user || req.user.role !== USER_ROLES.COMPANY || !req.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company only");
  }
  const user = await internService.createCompanyCoordinator(req.user.companyId, {
    email: req.body.email,
    password: req.body.password,
    displayName: req.body.displayName,
  });
  return res.status(201).json(user);
});

export const getCompanyCoordinators = asyncHandler(async (req, res) => {
  if (!req.user || req.user.role !== USER_ROLES.COMPANY || !req.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company only");
  }
  const coordinators = await internService.listCompanyCoordinators(req.user.companyId);
  return res.json({ data: coordinators });
});

export const checkActiveInternship = asyncHandler(async (req, res) => {
  if (!req.user || !req.user.studentId) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  const active = await internService.hasActivePlacement(req.user.studentId);
  return res.json({ active });
});
