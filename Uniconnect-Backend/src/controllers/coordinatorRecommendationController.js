import path from "node:path";
import { config } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import * as coordinatorRecommendationService from "../services/coordinatorRecommendationService.js";
import { USER_ROLES } from "../constants/roles.js";

function assertUniCoordinator(req) {
  if (!req.user) {
    throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  }
  if (req.user.role !== USER_ROLES.UNIVERSITY_COORDINATOR || !req.user.universityId) {
    throw new AppError(403, "FORBIDDEN", "University coordinator only");
  }
  return { userId: req.user.id, universityId: req.user.universityId };
}

function buildPublicCvFileUrl(cvFileId) {
  const base = String(config.publicApiBaseUrl || "").replace(/\/$/, "");
  return `${base}/api/v1/students/cv/${encodeURIComponent(cvFileId)}/file`;
}

/**
 * multer.any() returns an array; multer.fields() returns a map keyed by field name.
 * @param {import('express').Request} req
 */
function parseCvUploads(req) {
  /** @type {Record<string, import('express').Multer.File>} */
  const cvFiles = {};
  const files = req.files;
  if (Array.isArray(files)) {
    for (const file of files) {
      if (file?.fieldname?.startsWith("cv_")) {
        cvFiles[file.fieldname] = file;
      }
    }
    return cvFiles;
  }
  if (files && typeof files === "object") {
    for (const [field, file] of Object.entries(files)) {
      if (!field.startsWith("cv_")) continue;
      if (Array.isArray(file)) {
        if (file[0]) cvFiles[field] = file[0];
      } else if (file) {
        cvFiles[field] = file;
      }
    }
  }
  return cvFiles;
}

export const browseCompanies = asyncHandler(async (req, res) => {
  assertUniCoordinator(req);
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const limit = req.query.limit != null ? Number(req.query.limit) : 100;
  const rows = await coordinatorRecommendationService.browseCompanies(q, limit);
  return res.json({
    data: rows.map((r) => ({
      id: r.id,
      name: r.name,
      industry: r.industry,
      location: r.location,
      website: r.website,
      image: r.image,
      description: r.description,
      openInternshipsCount: r.open_internships_count,
    })),
  });
});

export const postRecommendStudents = asyncHandler(async (req, res) => {
  const { userId, universityId } = assertUniCoordinator(req);
  const companyId = String(req.params.companyId || "");
  let recommendations = [];
  try {
    recommendations = JSON.parse(String(req.body.recommendations || "[]"));
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "recommendations must be valid JSON");
  }
  if (!Array.isArray(recommendations) || recommendations.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "At least one recommendation is required");
  }

  const cvFiles = parseCvUploads(req);

  const created = await coordinatorRecommendationService.recommendStudentsToCompany({
    coordinatorUserId: userId,
    universityId,
    companyId,
    recommendations,
    cvFiles,
    buildPublicFileUrl: buildPublicCvFileUrl,
  });

  return res.status(201).json({ data: created });
});
