import { USER_ROLES } from "../constants/roles.js";
import * as applicationService from "../services/applicationService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import path from "node:path";

/**
 * @param {import('express').Request} req
 */
function assertStudent(req) {
  const u = /** @type {import('express').Request & { user?: { role: string, studentId?: string } }} */ (req);
  if (!u.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  if (u.user.role !== USER_ROLES.STUDENT || !u.user.studentId) {
    throw new AppError(403, "FORBIDDEN", "Student only");
  }
  return { studentId: u.user.studentId, user: u.user };
}

export const postApplication = asyncHandler(async (req, res) => {
  const { studentId } = assertStudent(req);
  const row = await applicationService.createApplication(studentId, {
    internshipId: req.body.internshipId,
    cvFileId: req.body.cvFileId,
    coverLetter: req.body.coverLetter,
    availability: req.body.availability,
  });
  return res.status(201).json(row);
});

export const getMy = asyncHandler(async (req, res) => {
  const { studentId } = assertStudent(req);
  const list = await applicationService.listApplicationsForStudent(studentId);
  return res.json({ data: list });
});

export const getCompany = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  const isAdmin = req.user.role === USER_ROLES.ADMIN;
  const isCompanySide =
    req.user.role === USER_ROLES.COMPANY || req.user.role === USER_ROLES.INTERNSHIP_COORDINATOR;
  if (!isAdmin && (!isCompanySide || !req.user.companyId)) {
    throw new AppError(403, "FORBIDDEN", "Company or admin only");
  }
  const list = await applicationService.listApplicationsForCompany(req.user.companyId, isAdmin);
  return res.json({ data: list });
});

export const getCompanyStudentProfile = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (req.user.role !== USER_ROLES.COMPANY || !req.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company only");
  }
  const row = await applicationService.getApplicantStudentProfileForCompany(
    req.user.companyId,
    req.params.studentId
  );
  return res.json(row);
});

export const getCompanyApplicationDetails = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (req.user.role !== USER_ROLES.COMPANY || !req.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company only");
  }
  const row = await applicationService.getApplicationDetailsForCompany(
    req.user.companyId,
    req.params.id
  );
  return res.json(row);
});

export const getCompanyApplicationCvFile = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (req.user.role !== USER_ROLES.COMPANY || !req.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company only");
  }
  const info = await applicationService.getApplicationCvDownloadForCompany(
    req.user.companyId,
    req.params.id
  );
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Content-Security-Policy", "frame-ancestors *");
  res.removeHeader("X-Frame-Options");
  res.setHeader("Content-Type", info.mimeType);
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${String(info.downloadName || "cv.pdf").replace(/"/g, "")}"`
  );
  res.sendFile(path.resolve(info.absolutePath));
});

export const patchMessage = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(req.user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company or internship coordinator only");
  }
  const row = await applicationService.updateApplicationCompanyMessage(
    req.params.id,
    req.user,
    req.body.message
  );
  return res.json(row);
});

export const patchStatus = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (req.user.role !== USER_ROLES.STUDENT && req.user.role !== USER_ROLES.COMPANY) {
    throw new AppError(403, "FORBIDDEN", "Only students and companies can update status");
  }
  const row = await applicationService.updateApplicationStatus(
    req.params.id,
    req.body.status,
    req.user,
    req.body.message
  );
  return res.json(row);
});
