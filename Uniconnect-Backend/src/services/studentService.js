import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { query, withTransaction } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

/** On-disk CV files (repo: Uniconnect-Backend/uploads/cvs). */
const CV_UPLOAD_DIR = path.join(process.cwd(), "uploads", "cvs");

const ALLOWED_CV_EXT = new Set([".pdf", ".doc", ".docx"]);

/**
 * @param {string} [originalName]
 * @param {string|null} [mimeType]
 */
function extensionForCv(originalName, mimeType) {
  let ext = path.extname(String(originalName || "")).toLowerCase();
  if (!ALLOWED_CV_EXT.has(ext)) {
    const m = String(mimeType || "").toLowerCase();
    if (m.includes("pdf")) ext = ".pdf";
    else if (m.includes("wordprocessingml")) ext = ".docx";
    else if (m.includes("msword")) ext = ".doc";
    else ext = ".pdf";
  }
  return ext;
}

/**
 * @param {import('pg').QueryResultRow} row
 */
export function resolveCvDiskPathFromRow(row) {
  const ext = extensionForCv(row.file_name, row.mime_type);
  return path.join(CV_UPLOAD_DIR, `${row.id}${ext}`);
}

/**
 * @param {import('pg').QueryResultRow} row
 */
async function unlinkCvFileFromDisk(row) {
  const abs = resolveCvDiskPathFromRow(row);
  try {
    await fs.unlink(abs);
  } catch {
    // ignore missing file
  }
}

/**
 * @param {import('pg').QueryResultRow} row
 */
function normalizeGpaValue(value) {
  if (value == null) return null;
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  if (n > 4) return Math.round((n / 100) * 400) / 100;
  return Math.round(n * 100) / 100;
}

export function formatStudentProfile(row) {
  const gpaRaw = row.gpa;
  return {
    id: row.id,
    userId: row.user_id,
    universityId: row.university_id,
    studentUniversityId: row.student_university_id,
    program: row.program,
    graduationYear: row.graduation_year,
    gpa: gpaRaw != null ? normalizeGpaValue(gpaRaw) : null,
    studyYear: row.study_year != null ? Number(row.study_year) : null,
    displayName: row.user_display_name ?? null,
    image: row.image ?? null,
    preferredLocation: row.preferred_location ?? null,
    internshipTypePreference: row.internship_type_preference ?? "ANY",
    careerInterestsKeywords: row.career_interests_keywords ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    universityName: row.university_name,
    universityCity: row.university_city,
    universityCountry: row.university_country,
  };
}

/**
 * @param {string} userId
 */
export async function getStudentProfileByUserId(userId) {
  const { rows } = await query(
    `SELECT s.*, u.name AS university_name, u.city AS university_city, u.country AS university_country,
            usr.display_name AS user_display_name
     FROM students s
     LEFT JOIN universities u ON u.id = s.university_id
     LEFT JOIN users usr ON usr.id = s.user_id
     WHERE s.user_id = $1`,
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Student profile not found");
  }
  return formatStudentProfile(rows[0]);
}

/**
 * @param {string} userId
 * @param {object} body
 */
export async function updateStudentProfile(userId, body) {
  const exists = await query(`SELECT s.id FROM students s WHERE s.user_id = $1`, [userId]);
  if (exists.rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Student profile not found");
  }
  const map = {
    universityId: "university_id",
    program: "program",
    graduationYear: "graduation_year",
    studentUniversityId: "student_university_id",
    gpa: "gpa",
    studyYear: "study_year",
    image: "image",
    preferredLocation: "preferred_location",
    internshipTypePreference: "internship_type_preference",
    careerInterestsKeywords: "career_interests_keywords",
  };
  const sets = [];
  const vals = [];
  let p = 1;
  for (const [k, col] of Object.entries(map)) {
    if (body[k] !== undefined) {
      sets.push(`${col} = $${p++}`);
      if (k === "studentUniversityId" && body[k] != null) {
        vals.push(String(body[k]).trim());
      } else if (k === "image") {
        vals.push(body[k] === "" || body[k] == null ? null : String(body[k]));
      } else if (k === "preferredLocation") {
        vals.push(body[k] === "" || body[k] == null ? null : String(body[k]).trim().slice(0, 500));
      } else if (k === "careerInterestsKeywords") {
        vals.push(body[k] === "" || body[k] == null ? null : String(body[k]).trim().slice(0, 2000));
      } else if (k === "internshipTypePreference") {
        const u = String(body[k] ?? "ANY")
          .trim()
          .toUpperCase();
        vals.push(["ONSITE", "ONLINE", "MIXED", "ANY"].includes(u) ? u : "ANY");
      } else {
        vals.push(body[k]);
      }
    }
  }
  if (body.universityId !== undefined && body.universityId !== null) {
    const ex = await query("SELECT id FROM universities WHERE id = $1", [body.universityId]);
    if (ex.rows.length === 0) {
      throw new AppError(404, "UNIVERSITY_NOT_FOUND", "University not found");
    }
  }
  const wantsUser = body.displayName !== undefined;
  if (!wantsUser && sets.length === 0) {
    return getStudentProfileByUserId(userId);
  }

  await withTransaction(async (client) => {
    if (wantsUser) {
      const dn =
        body.displayName === null || body.displayName === ""
          ? null
          : String(body.displayName).trim().slice(0, 200);
      await client.query(`UPDATE users SET display_name = $1, updated_at = now() WHERE id = $2`, [dn, userId]);
    }
    if (sets.length > 0) {
      sets.push("updated_at = now()");
      const wherePh = p;
      vals.push(userId);
      try {
        await client.query(`UPDATE students SET ${sets.join(", ")} WHERE user_id = $${wherePh}`, vals);
      } catch (err) {
        const code = err && typeof err === "object" && "code" in err ? String(/** @type {{ code?: string }} */ (err).code) : "";
        const constraint =
          err && typeof err === "object" && "constraint" in err
            ? String(/** @type {{ constraint?: string }} */ (err).constraint || "")
            : "";
        const detail =
          err && typeof err === "object" && "detail" in err ? String(/** @type {{ detail?: string }} */ (err).detail || "") : "";
        if (
          code === "23505" &&
          (String(constraint) === "students_university_student_campus_unique" || detail.includes("student_university_id"))
        ) {
          throw new AppError(
            409,
            "DUPLICATE_STUDENT_CAMPUS_ID",
            "This student ID is already in use at the selected university."
          );
        }
        throw err;
      }
    }
  });
  return getStudentProfileByUserId(userId);
}

/**
 * @param {string} universityId
 */
export async function listStudentsByUniversityId(universityId) {
  const { rows } = await query(
    `SELECT s.id,
            s.user_id,
            s.university_id,
            s.student_university_id,
            s.program,
            s.graduation_year,
            s.created_at,
            s.updated_at,
            u.name AS university_name,
            usr.email AS user_email,
            usr.display_name AS user_display_name,
            EXISTS (
              SELECT 1 FROM cv_files c WHERE c.student_id = s.id LIMIT 1
            ) AS has_cv,
            active_rec.id AS active_recommendation_id,
            active_rec.status AS active_recommendation_status,
            active_rec.company_id AS active_recommendation_company_id,
            active_rec.company_name AS active_recommendation_company_name
     FROM students s
     JOIN users usr ON usr.id = s.user_id
     LEFT JOIN universities u ON u.id = s.university_id
     LEFT JOIN LATERAL (
       SELECT r.id,
              r.status,
              r.company_id,
              c.name AS company_name
       FROM coordinator_company_recommendations r
       JOIN companies c ON c.id = r.company_id
       WHERE r.student_id = s.id
         AND r.status IN ('PENDING', 'INTERVIEW_SCHEDULED')
         AND NOT EXISTS (
           SELECT 1
           FROM internship_placements ip
           LEFT JOIN applications a ON a.id = ip.application_id
           LEFT JOIN coordinator_company_recommendations placed_rec ON placed_rec.id = ip.recommendation_id
           WHERE COALESCE(a.student_id, placed_rec.student_id) = s.id
         )
       ORDER BY r.created_at DESC
       LIMIT 1
     ) active_rec ON true
     WHERE s.university_id = $1
     ORDER BY usr.display_name NULLS LAST, usr.email ASC`,
    [universityId]
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    universityId: r.university_id,
    studentUniversityId: r.student_university_id,
    program: r.program,
    graduationYear: r.graduation_year,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    universityName: r.university_name,
    email: r.user_email,
    displayName: r.user_display_name,
    hasCv: r.has_cv,
    activeRecommendation: r.active_recommendation_id
      ? {
          id: r.active_recommendation_id,
          status: r.active_recommendation_status,
          companyId: r.active_recommendation_company_id,
          companyName: r.active_recommendation_company_name,
        }
      : null,
  }));
}

/**
 * @param {string} universityId
 * @param {string} studentId
 */
export async function getStudentProfileForUniversityCoordinator(universityId, studentId) {
  const { rows } = await query(
    `SELECT s.*, u.name AS university_name, u.city AS university_city, u.country AS university_country,
            usr.display_name AS user_display_name, usr.email AS user_email,
            EXISTS (
              SELECT 1 FROM cv_files c WHERE c.student_id = s.id LIMIT 1
            ) AS has_cv
     FROM students s
     JOIN users usr ON usr.id = s.user_id
     LEFT JOIN universities u ON u.id = s.university_id
     WHERE s.id = $1::uuid AND s.university_id = $2::uuid`,
    [studentId, universityId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Student not found at your university");
  }
  const row = rows[0];
  return {
    ...formatStudentProfile(row),
    email: row.user_email,
    hasCv: Boolean(row.has_cv),
  };
}

/**
 * @param {import('pg').QueryResultRow} row
 */
export function formatCvFileRow(row) {
  const sz = row.file_size_bytes;
  let parsed = null;
  if (row.analysis_json != null) {
    try {
      parsed = typeof row.analysis_json === "string" ? JSON.parse(row.analysis_json) : row.analysis_json;
    } catch {
      parsed = null;
    }
  }
  const rawSkills = parsed?.skills;
  const extractedSkills = Array.isArray(rawSkills)
    ? [...new Set(rawSkills.map((s) => String(s).trim()).filter(Boolean))].slice(0, 30)
    : [];

  return {
    id: row.id,
    fileName: row.file_name,
    mimeType: row.mime_type,
    fileSizeBytes: sz != null ? Number(sz) : null,
    isPrimary: Boolean(row.is_primary),
    uploadedAt: row.uploaded_at,
    storageKey: row.storage_key,
    analyzedAt: row.analyzed_at ?? null,
    analysisError: row.analysis_error ?? null,
    fieldOfStudy: parsed?.fieldOfStudy ?? null,
    analysisSummary: parsed?.summary ?? null,
    internshipTypePreference: parsed?.internshipTypePreference ?? null,
    extractedSkills,
  };
}

/**
 * @param {string} studentId
 */
export async function listCvFilesForStudent(studentId) {
  const { rows } = await query(
    `SELECT id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at,
            analysis_json, analyzed_at, analysis_error
     FROM cv_files
     WHERE student_id = $1
     ORDER BY is_primary DESC NULLS LAST, uploaded_at DESC`,
    [studentId]
  );
  return rows.map(formatCvFileRow);
}

/**
 * @param {string} studentId
 * @param {string} cvFileId
 */
export async function setPrimaryCvForStudent(studentId, cvFileId) {
  const { rows: own } = await query(
    `SELECT id FROM cv_files WHERE id = $1 AND student_id = $2`,
    [cvFileId, studentId]
  );
  if (own.length === 0) {
    throw new AppError(404, "NOT_FOUND", "CV file not found");
  }
  await query(`UPDATE cv_files SET is_primary = (id = $1::uuid) WHERE student_id = $2::uuid`, [cvFileId, studentId]);
  const { rows } = await query(
    `SELECT id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at,
            analysis_json, analyzed_at, analysis_error
     FROM cv_files WHERE id = $1`,
    [cvFileId]
  );
  return formatCvFileRow(rows[0]);
}

export async function deleteCvFileForStudent(studentId, cvFileId) {
  const { rows: own } = await query(
    `SELECT id, file_name, mime_type FROM cv_files WHERE id = $1 AND student_id = $2`,
    [cvFileId, studentId]
  );
  if (own.length === 0) {
    throw new AppError(404, "NOT_FOUND", "CV file not found");
  }
  const { rows: used } = await query(
    `SELECT 1 FROM applications
     WHERE cv_file_id = $1
       AND status NOT IN ('WITHDRAWN', 'REJECTED')
     LIMIT 1`,
    [cvFileId]
  );
  if (used.length > 0) {
    throw new AppError(
      409,
      "CV_IN_USE",
      "This CV is linked to an active application and cannot be deleted. Withdraw or finish that application first, or upload a new CV for future applications."
    );
  }
  const { rows: recUsed } = await query(
    `SELECT 1 FROM coordinator_company_recommendations
     WHERE cv_file_id = $1
       AND status NOT IN ('REJECTED', 'WITHDRAWN')
     LIMIT 1`,
    [cvFileId]
  );
  if (recUsed.length > 0) {
    throw new AppError(
      409,
      "CV_IN_USE",
      "This CV is linked to an active coordinator recommendation and cannot be deleted."
    );
  }
  await unlinkCvFileFromDisk(own[0]);
  await query(`DELETE FROM cv_files WHERE id = $1`, [cvFileId]);
}

/**
 * Save multipart CV to disk and set storage_key to a public API URL for iframe preview.
 * @param {string} studentId
 * @param {{ buffer: Buffer, originalName: string, mimeType: string, fileSizeBytes: number, isPrimary: boolean }} input
 * @param {(cvFileId: string) => string} buildPublicFileUrl
 */
export async function createCvFileWithDiskData(studentId, input, buildPublicFileUrl) {
  const isPrimary = Boolean(input.isPrimary);
  const safeName = path.basename(String(input.originalName || "cv.pdf")).replace(/[^\w.\-()+ ]/g, "_").slice(0, 500);
  const { rows } = await query(
    `INSERT INTO cv_files (student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at`,
    [studentId, "pending", safeName || "cv.pdf", input.mimeType || null, input.fileSizeBytes ?? null, isPrimary]
  );
  const row = rows[0];
  const id = String(row.id);
  const ext = extensionForCv(safeName, input.mimeType);
  const diskPath = path.join(CV_UPLOAD_DIR, `${id}${ext}`);
  try {
    mkdirSync(CV_UPLOAD_DIR, { recursive: true });
    await fs.writeFile(diskPath, input.buffer);
  } catch (err) {
    await query(`DELETE FROM cv_files WHERE id = $1`, [id]);
    throw err;
  }
  const publicUrl = buildPublicFileUrl(id);
  await query(`UPDATE cv_files SET storage_key = $1 WHERE id = $2`, [publicUrl, id]);
  if (isPrimary) {
    await query(`UPDATE cv_files SET is_primary = (id = $1::uuid) WHERE student_id = $2::uuid`, [id, studentId]);
  }
  const { rows: finalRows } = await query(
    `SELECT id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at,
            analysis_json, analyzed_at, analysis_error
     FROM cv_files WHERE id = $1`,
    [id]
  );
  return formatCvFileRow(finalRows[0]);
}

/**
 * @param {string} studentId
 * @param {string} cvFileId
 */
export async function getCvFileDiskPathForDownload(studentId, cvFileId) {
  const { rows } = await query(
    `SELECT id, student_id, file_name, mime_type FROM cv_files WHERE id = $1 AND student_id = $2`,
    [cvFileId, studentId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "CV file not found");
  }
  const row = rows[0];
  const abs = resolveCvDiskPathFromRow(row);
  try {
    await fs.access(abs);
  } catch {
    throw new AppError(404, "FILE_NOT_ON_DISK", "CV file content is not available on the server");
  }
  const downloadName = path.basename(String(row.file_name || "cv.pdf")) || "cv.pdf";
  return {
    absolutePath: abs,
    mimeType: row.mime_type || "application/octet-stream",
    downloadName,
  };
}

/**
 * @param {string} studentId
 * @param {object} body
 */
export async function createCvFile(studentId, body) {
  const storageKey = body.storageKey || `local/${studentId}/${randomUUID()}`;
  const isPrimary = Boolean(body.isPrimary);
  const { rows } = await query(
    `INSERT INTO cv_files (student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at`,
    [
      studentId,
      storageKey,
      body.fileName ?? null,
      body.mimeType ?? null,
      body.fileSizeBytes ?? null,
      isPrimary,
    ]
  );
  const row = rows[0];
  if (isPrimary) {
    await query(`UPDATE cv_files SET is_primary = (id = $1::uuid) WHERE student_id = $2::uuid`, [row.id, studentId]);
    const { rows: refreshed } = await query(
      `SELECT id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary, uploaded_at,
              analysis_json, analyzed_at, analysis_error
       FROM cv_files WHERE id = $1`,
      [row.id]
    );
    return refreshed[0] || row;
  }
  return row;
}
