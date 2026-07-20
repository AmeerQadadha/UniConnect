import { USER_ROLES } from "../constants/roles.js";
import * as companyService from "../services/companyService.js";
import * as internshipService from "../services/internshipService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function assertCompanyContext(req) {
  const u = /** @type {import('express').Request & { user?: { companyId?: string, role: string } }} */ (req);
  if (!u.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  if (u.user.role !== USER_ROLES.COMPANY || !u.user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Company context required");
  }
  return u.user.companyId;
}

export const getMe = asyncHandler(async (req, res) => {
  const id = assertCompanyContext(req);
  const row = await companyService.getCompanyById(id);
  return res.json(row);
});

export const getPublicById = asyncHandler(async (req, res) => {
  const row = await companyService.getPublicCompanyById(req.params.companyId);
  return res.json(row);
});

export const getPublicInternships = asyncHandler(async (req, res) => {
  await companyService.getPublicCompanyById(req.params.companyId);
  const list = await internshipService.listInternshipsByCompany(req.params.companyId, {
    status: "open",
    limit: 100,
    offset: 0,
  });
  return res.json({ data: list });
});

export const patchMe = asyncHandler(async (req, res) => {
  const id = assertCompanyContext(req);
  const row = await companyService.updateCompany(id, req.body);
  return res.json(row);
});
