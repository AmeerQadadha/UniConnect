import path from "node:path";
import { USER_ROLES } from "../constants/roles.js";
import { config } from "../config/env.js";
import { generateCvAiNotesForStudent } from "../services/cvAiNotesService.js";
import { runCvAnalysisForFileId } from "../services/cvAnalysisService.js";
import * as recommendationService from "../services/recommendationService.js";
import * as studentService from "../services/studentService.js";
import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

function assertStudentContext(req) {
  const u = /** @type {import('express').Request & { user?: { id: string, role: string, studentId?: string } }} */ (req);
  if (!u.user) throw new AppError(400, "USER_CONTEXT_REQUIRED", "X-User-Id header is required in v1");
  if (u.user.role !== USER_ROLES.STUDENT || !u.user.studentId) {
    throw new AppError(403, "FORBIDDEN", "Student context required");
  }
  return { userId: u.user.id, studentId: u.user.studentId };
}

export const getMe = asyncHandler(async (req, res) => {
  const { userId } = assertStudentContext(req);
  const profile = await studentService.getStudentProfileByUserId(userId);
  return res.json(profile);
});

export const listByCoordinatorUniversity = asyncHandler(async (req, res) => {
  const universityId = req.user?.universityId;
  if (!universityId) {
    throw new AppError(400, "UNIVERSITY_CONTEXT_REQUIRED", "Coordinator is not linked to a university");
  }
  const data = await studentService.listStudentsByUniversityId(universityId);
  return res.json({ data });
});

export const getStudentByCoordinatorUniversity = asyncHandler(async (req, res) => {
  const universityId = req.user?.universityId;
  if (!universityId) {
    throw new AppError(400, "UNIVERSITY_CONTEXT_REQUIRED", "Coordinator is not linked to a university");
  }
  const profile = await studentService.getStudentProfileForUniversityCoordinator(
    universityId,
    req.params.studentId
  );
  return res.json(profile);
});

export const patchMe = asyncHandler(async (req, res) => {
  const { userId } = assertStudentContext(req);
  const profile = await studentService.updateStudentProfile(userId, req.body);
  return res.json(profile);
});

export const getCvList = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const data = await studentService.listCvFilesForStudent(studentId);
  return res.json({ data });
});

export const getInternshipRecommendations = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const result = await recommendationService.listInternshipRecommendationsForStudent(studentId);
  return res.json({
    data: result.items,
    cvFileId: result.cvFileId,
    analysisPending: result.analysisPending,
    rankingMethod: result.rankingMethod ?? "rules",
    cached: Boolean(result.cached),
  });
});

export const postReanalyzeInternshipRecommendations = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const result = await recommendationService.listInternshipRecommendationsForStudent(studentId, {
    forceRefresh: true,
  });
  return res.json({
    data: result.items,
    cvFileId: result.cvFileId,
    analysisPending: result.analysisPending,
    rankingMethod: result.rankingMethod ?? "rules",
    cached: Boolean(result.cached),
  });
});

export const postCv = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const row = await studentService.createCvFile(studentId, req.body);
  return res.status(201).json(studentService.formatCvFileRow(row));
});

export const postCvFile = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  if (!req.file?.buffer) {
    throw new AppError(400, "FILE_REQUIRED", 'Multipart field "file" with PDF/DOC/DOCX is required');
  }
  const isPrimary = String(req.body?.isPrimary ?? "true").toLowerCase() !== "false";
  const base = (config.publicApiBaseUrl || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
  const row = await studentService.createCvFileWithDiskData(
    studentId,
    {
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSizeBytes: req.file.size,
      isPrimary,
    },
    (cvId) => `${base}/api/v1/students/cv/${cvId}/file`
  );
  return res.status(201).json(row);
});

export const getCvFile = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const info = await studentService.getCvFileDiskPathForDownload(studentId, req.params.id);
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Content-Security-Policy", "frame-ancestors *");
  res.removeHeader("X-Frame-Options");
  res.setHeader("Content-Type", info.mimeType);
  res.setHeader("Content-Disposition", "inline");
  res.sendFile(path.resolve(info.absolutePath));
});

export const patchCv = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const row = await studentService.setPrimaryCvForStudent(studentId, req.params.id);
  return res.json(row);
});

export const postAnalyzeCv = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const cvFileId = req.params.id;
  const { rows } = await query(`SELECT id FROM cv_files WHERE id = $1::uuid AND student_id = $2::uuid`, [
    cvFileId,
    studentId,
  ]);
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "CV file not found");
  }
  await runCvAnalysisForFileId(cvFileId);
  const { rows: out } = await query(
    `SELECT id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at,
            analysis_json, analyzed_at, analysis_error
     FROM cv_files WHERE id = $1::uuid`,
    [cvFileId]
  );
  return res.json(studentService.formatCvFileRow(out[0]));
});

export const postCvAiNotes = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  const cvFileIdRaw = req.query?.cvFileId;
  const cvFileId = typeof cvFileIdRaw === "string" ? cvFileIdRaw : undefined;
  const out = await generateCvAiNotesForStudent({ studentId, cvFileId });
  return res.json(out);
});

export const deleteCv = asyncHandler(async (req, res) => {
  const { studentId } = assertStudentContext(req);
  await studentService.deleteCvFileForStudent(studentId, req.params.id);
  return res.status(204).send();
});
