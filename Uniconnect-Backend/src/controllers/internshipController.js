import * as internshipService from "../services/internshipService.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getInternships = asyncHandler(async (req, res) => {
  const q = /** @type {import('express').Request & { query: { status?: string, limit?: number, offset?: number } }} */ (req);
  const list = await internshipService.listInternships({
    status: q.query.status,
    limit: q.query.limit,
    offset: q.query.offset,
  });
  return res.json({ data: list });
});

export const getInternship = asyncHandler(async (req, res) => {
  const row = await internshipService.getInternshipById(req.params.id);
  return res.json(row);
});

export const postInternship = asyncHandler(async (req, res) => {
  const c = /** @type {import('express').Request & { user?: { companyId?: string } }} */ (req);
  if (!c.user?.companyId) {
    throw new AppError(403, "FORBIDDEN", "No company context");
  }
  const row = await internshipService.createInternship(c.user.companyId, req.body);
  return res.status(201).json(row);
});

export const patchInternship = asyncHandler(async (req, res) => {
  const c = /** @type {import('express').Request & { user?: { companyId?: string } }} */ (req);
  if (!c.user?.companyId) {
    throw new AppError(403, "FORBIDDEN", "No company context");
  }
  const row = await internshipService.updateInternship(c.user.companyId, req.params.id, req.body);
  return res.json(row);
});

export const deleteInternship = asyncHandler(async (req, res) => {
  const c = /** @type {import('express').Request & { user?: { companyId?: string } }} */ (req);
  if (!c.user?.companyId) {
    throw new AppError(403, "FORBIDDEN", "No company context");
  }
  await internshipService.deleteInternship(c.user.companyId, req.params.id);
  return res.status(204).send();
});
