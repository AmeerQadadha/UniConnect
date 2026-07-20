import { randomBytes } from "node:crypto";
import { query, withTransaction } from "../config/db.js";
import {
  assertBzuUniversityCoordinator,
  BZU_STUDENT_EMAIL_DOMAIN,
  BZU_STUDENT_ID_PATTERN,
  buildBzuStudentEmail,
} from "../constants/bzu.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword } from "../utils/password.js";
import { getCompanyById } from "./companyService.js";
import { sendCoordinatorCreatedStudentEmail } from "./emailService.js";
import { notifyCoordinatorRecommendationCreated } from "./notificationEvents.js";
import { createCvFileWithDiskData } from "./studentService.js";

/**
 * @returns {string}
 */
export function generateTempPassword() {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const all = upper + lower + digits;
  const pick = (chars) => chars[randomBytes(1)[0] % chars.length];
  let pwd = pick(upper) + pick(lower) + pick(digits);
  for (let i = 0; i < 9; i += 1) pwd += pick(all);
  return pwd
    .split("")
    .sort(() => (randomBytes(1)[0] & 1) - 0.5)
    .join("");
}

/**
 * @param {string} userId
 */
async function getUniCoordinatorIdForUser(userId) {
  const { rows } = await query(`SELECT id FROM uni_coordinators WHERE user_id = $1`, [userId]);
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Coordinator profile not found");
  }
  return rows[0].id;
}

/**
 * @param {string} q
 * @param {number} [limit]
 */
export async function browseCompanies(q = "", limit = 100) {
  const term = String(q || "").trim();
  const cap = Math.min(Math.max(Number(limit) || 100, 1), 200);
  if (!term) {
    const { rows } = await query(
      `SELECT c.id, c.name, c.industry, c.location, c.website, c.image, c.description,
              (SELECT COUNT(*)::int FROM internships i WHERE i.company_id = c.id AND i.status = 'open') AS open_internships_count
       FROM companies c
       ORDER BY c.name ASC
       LIMIT $1`,
      [cap]
    );
    return rows;
  }
  const like = `%${term.replace(/[%_\\]/g, "\\$&")}%`;
  const { rows } = await query(
    `SELECT c.id, c.name, c.industry, c.location, c.website, c.image, c.description,
            (SELECT COUNT(*)::int FROM internships i WHERE i.company_id = c.id AND i.status = 'open') AS open_internships_count
     FROM companies c
     WHERE c.name ILIKE $1 ESCAPE '\\'
        OR COALESCE(c.industry, '') ILIKE $1 ESCAPE '\\'
        OR COALESCE(c.location, '') ILIKE $1 ESCAPE '\\'
     ORDER BY c.name ASC
     LIMIT $2`,
    [like, cap]
  );
  return rows;
}

/**
 * @param {string} studentId
 * @param {string} universityId
 */
async function assertStudentAtUniversity(studentId, universityId) {
  const { rows } = await query(
    `SELECT s.id, s.student_university_id, u.email, u.display_name
     FROM students s
     JOIN users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.university_id = $2`,
    [studentId, universityId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Student not found at your university");
  }
  return rows[0];
}

/**
 * @param {string} studentId
 * @param {string} companyId
 * @param {string} coordinatorId
 * @param {string|null} cvFileId
 * @param {string} coverLetter
 */
async function insertRecommendation(studentId, companyId, coordinatorId, cvFileId, coverLetter) {
  try {
    const { rows } = await query(
      `INSERT INTO coordinator_company_recommendations
         (student_id, company_id, coordinator_id, cv_file_id, cover_letter)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [studentId, companyId, coordinatorId, cvFileId, coverLetter]
    );
    await notifyCoordinatorRecommendationCreated(rows[0].id);
    return rows[0];
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(/** @type {{ code?: string }} */ (err).code) : "";
    if (code === "23505") {
      throw new AppError(
        409,
        "ALREADY_RECOMMENDED",
        "This student already has a pending recommendation for this company"
      );
    }
    throw err;
  }
}

/**
 * @param {string} studentId
 * @param {import('express').Multer.File|undefined|null} file
 * @param {(cvFileId: string) => string} buildPublicFileUrl
 */
async function maybeUploadCvForStudent(studentId, file, buildPublicFileUrl) {
  if (!file?.buffer) return null;
  const row = await createCvFileWithDiskData(
    studentId,
    {
      buffer: file.buffer,
      originalName: file.originalname || "cv.pdf",
      mimeType: file.mimetype || "application/pdf",
      fileSizeBytes: file.size ?? file.buffer.length,
      isPrimary: true,
    },
    buildPublicFileUrl
  );
  return row.id;
}

/**
 * @param {string} studentUniversityId
 * @param {string} universityId
 */
async function findStudentByCampusId(studentUniversityId, universityId) {
  const { rows } = await query(
    `SELECT s.id, s.student_university_id, u.email, u.display_name
     FROM students s
     JOIN users u ON u.id = s.user_id
     WHERE s.university_id = $1 AND s.student_university_id = $2`,
    [universityId, studentUniversityId]
  );
  return rows[0] ?? null;
}

/**
 * @param {string} email
 */
async function findStudentByEmail(email) {
  const { rows } = await query(
    `SELECT s.id, s.student_university_id, u.email, u.display_name
     FROM students s
     JOIN users u ON u.id = s.user_id
     WHERE lower(u.email) = lower($1)`,
    [email]
  );
  return rows[0] ?? null;
}

/**
 * @param {{ studentUniversityId: string, universityId: string, displayName?: string|null }} input
 */
async function createProvisionalStudentAccount(input) {
  const studentUniversityId = String(input.studentUniversityId).trim();
  const email = buildBzuStudentEmail(studentUniversityId);
  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);
  const displayName = input.displayName?.trim() || `Student ${studentUniversityId}`;

  const out = await withTransaction(async (client) => {
    const existing = await client.query(`SELECT id FROM users WHERE lower(email) = lower($1)`, [email]);
    if (existing.rows.length > 0) {
      throw new AppError(409, "EMAIL_ALREADY_REGISTERED", "A student account with this email already exists");
    }
    const u = await client.query(
      `INSERT INTO users (email, password_hash, display_name, role, approval_status, approved_at, must_change_password, profile_incomplete)
       VALUES ($1, $2, $3, $4, 'APPROVED', now(), true, true)
       RETURNING id, email`,
      [email, passwordHash, displayName, USER_ROLES.STUDENT]
    );
    const userId = u.rows[0].id;
    const s = await client.query(
      `INSERT INTO students (user_id, university_id, student_university_id)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [userId, input.universityId, studentUniversityId]
    );
    return {
      studentId: s.rows[0].id,
      email: u.rows[0].email,
      tempPassword,
      created: true,
    };
  });

  return out;
}

/**
 * @param {{
 *   coordinatorUserId: string,
 *   universityId: string,
 *   companyId: string,
 *   recommendations: Array<{ key: string, mode: 'existing'|'new', studentId?: string, studentUniversityId?: string, note?: string }>,
 *   cvFiles: Record<string, import('express').Multer.File>,
 *   buildPublicFileUrl: (cvFileId: string) => string,
 * }} input
 */
export async function recommendStudentsToCompany(input) {
  assertBzuUniversityCoordinator(input.universityId);

  await getCompanyById(input.companyId);
  const coordinatorId = await getUniCoordinatorIdForUser(input.coordinatorUserId);
  const company = await getCompanyById(input.companyId);
  const created = [];

  for (const rec of input.recommendations) {
    const key = String(rec.key ?? "");
    const cvFile = input.cvFiles[`cv_${key}`];
    const note = String(rec.note ?? "").trim().slice(0, 2000);
    const coverLetter = note || "Recommended by university coordinator.";

    if (rec.mode === "existing") {
      if (!rec.studentId) {
        throw new AppError(400, "VALIDATION_ERROR", "studentId is required for existing students");
      }
      if (!cvFile?.buffer) {
        throw new AppError(400, "CV_REQUIRED", "CV upload is required for this recommendation");
      }
      await assertStudentAtUniversity(rec.studentId, input.universityId);
      const cvFileId = await maybeUploadCvForStudent(rec.studentId, cvFile, input.buildPublicFileUrl);
      const row = await insertRecommendation(rec.studentId, input.companyId, coordinatorId, cvFileId, coverLetter);
      created.push({ ...row, mode: "existing", tempAccountCreated: false });
      continue;
    }

    if (rec.mode === "new") {
      const campusId = String(rec.studentUniversityId ?? "").trim();
      if (!BZU_STUDENT_ID_PATTERN.test(campusId)) {
        throw new AppError(400, "INVALID_STUDENT_ID", "Student ID must be exactly 7 digits");
      }
      const expectedEmail = buildBzuStudentEmail(campusId);
      if (!expectedEmail.endsWith(BZU_STUDENT_EMAIL_DOMAIN)) {
        throw new AppError(400, "INVALID_EMAIL_FORMAT", "Generated email must use @student.birzeit.edu");
      }
      if (!cvFile?.buffer) {
        throw new AppError(400, "CV_REQUIRED", "CV upload is required when creating a new student account");
      }

      let studentId;
      let tempPassword = null;
      let accountEmail = expectedEmail;
      let tempAccountCreated = false;

      const byCampus = await findStudentByCampusId(campusId, input.universityId);
      const byEmail = byCampus ?? (await findStudentByEmail(expectedEmail));

      if (byEmail) {
        studentId = byEmail.id;
      } else {
        const provisional = await createProvisionalStudentAccount({
          studentUniversityId: campusId,
          universityId: input.universityId,
        });
        studentId = provisional.studentId;
        tempPassword = provisional.tempPassword;
        accountEmail = provisional.email;
        tempAccountCreated = true;
        try {
          await sendCoordinatorCreatedStudentEmail({
            to: accountEmail,
            email: accountEmail,
            tempPassword,
            companyName: company.name,
          });
        } catch {
          /* email failure should not roll back account + recommendation */
        }
      }

      const cvFileId = await maybeUploadCvForStudent(studentId, cvFile, input.buildPublicFileUrl);
      const row = await insertRecommendation(studentId, input.companyId, coordinatorId, cvFileId, coverLetter);
      created.push({
        ...row,
        mode: "new",
        tempAccountCreated,
        studentEmail: accountEmail,
        tempPassword: tempAccountCreated ? tempPassword : undefined,
      });
      continue;
    }

    throw new AppError(400, "VALIDATION_ERROR", "Each recommendation must use mode existing or new");
  }

  return created;
}

/**
 * @param {string} studentId
 */
export async function listRecommendationsForStudent(studentId) {
  const { rows } = await query(
    `SELECT r.*,
            c.name AS company_name,
            cf.file_name AS cv_file_name,
            coord_u.display_name AS coordinator_name
     FROM coordinator_company_recommendations r
     JOIN companies c ON c.id = r.company_id
     LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
     JOIN uni_coordinators uc ON uc.id = r.coordinator_id
     JOIN users coord_u ON coord_u.id = uc.user_id
     WHERE r.student_id = $1
     ORDER BY r.created_at DESC`,
    [studentId]
  );
  return rows;
}

/**
 * @param {string} companyId
 */
export async function listRecommendationsForCompany(companyId) {
  const { rows } = await query(
    `SELECT r.*,
            u.display_name AS student_display_name,
            u.email AS student_email,
            s.program AS student_program,
            s.student_university_id,
            cf.file_name AS cv_file_name,
            coord_u.display_name AS coordinator_name
     FROM coordinator_company_recommendations r
     JOIN students s ON s.id = r.student_id
     JOIN users u ON u.id = s.user_id
     LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
     JOIN uni_coordinators uc ON uc.id = r.coordinator_id
     JOIN users coord_u ON coord_u.id = uc.user_id
     WHERE r.company_id = $1
     ORDER BY r.created_at DESC`,
    [companyId]
  );
  return rows;
}
