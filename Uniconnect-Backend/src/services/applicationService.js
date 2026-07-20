import { query } from "../config/db.js";
import { APPLICATION_STATUS, USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import {
  notifyApplicationStatusChanged,
  notifyApplicationSubmitted,
  notifyCoordinatorRecommendationStatusChanged,
  notifyInterviewDetailsUpdated,
} from "./notificationEvents.js";
import { sendMessage } from "./mailService.js";
import { getCvFileDiskPathForDownload } from "./studentService.js";

/**
 * @param {string} studentId
 * @param {{ internshipId: string, cvFileId: string, coverLetter: string, availability?: string|null }} input
 */
export async function createApplication(studentId, input) {
  const { rows: irows } = await query("SELECT id, status FROM internships WHERE id = $1", [
    input.internshipId,
  ]);
  if (irows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Internship not found");
  }
  if (irows[0].status !== "open") {
    throw new AppError(400, "INTERNSHIP_NOT_OPEN", "Internship is not accepting applications");
  }

  const { rows: activePlacements } = await query(
    `SELECT ip.id FROM internship_placements ip
     LEFT JOIN applications a ON a.id = ip.application_id
     LEFT JOIN coordinator_company_recommendations rec ON rec.id = ip.recommendation_id
     WHERE COALESCE(a.student_id, rec.student_id) = $1 AND ip.status = 'active'
     LIMIT 1`,
    [studentId]
  );
  if (activePlacements.length > 0) {
    throw new AppError(400, "ACTIVE_INTERNSHIP", "You cannot apply while you are in an active internship");
  }

  const { rows: cvrows } = await query(
    "SELECT id, student_id FROM cv_files WHERE id = $1",
    [input.cvFileId]
  );
  if (cvrows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "CV file not found");
  }
  if (cvrows[0].student_id !== studentId) {
    throw new AppError(403, "FORBIDDEN", "CV file does not belong to this student");
  }

  const coverLetter = String(input.coverLetter || "").trim();
  const availability =
    input.availability == null || input.availability === ""
      ? null
      : String(input.availability).trim().slice(0, 200);

  const { rows: existingRows } = await query(
    `SELECT id, status FROM applications WHERE student_id = $1 AND internship_id = $2`,
    [studentId, input.internshipId]
  );

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    if (existing.status === APPLICATION_STATUS.REJECTED) {
      const { rows } = await query(
        `UPDATE applications
         SET cv_file_id = $1,
             cover_letter = $2,
             availability = $3,
             status = $4,
             company_message = NULL,
             company_message_at = NULL,
             applied_at = NOW(),
             updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [
          input.cvFileId,
          coverLetter,
          availability,
          APPLICATION_STATUS.PENDING,
          existing.id,
        ]
      );
      const reactivated = rows[0];
      await notifyApplicationSubmitted(reactivated.id);
      return reactivated;
    }
    throw new AppError(409, "ALREADY_APPLIED", "You have already applied to this internship");
  }

  try {
    const { rows } = await query(
      `INSERT INTO applications (student_id, internship_id, cv_file_id, cover_letter, availability)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [studentId, input.internshipId, input.cvFileId, coverLetter, availability]
    );
    const created = rows[0];
    await notifyApplicationSubmitted(created.id);
    return created;
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String(/** @type {{ code: string }} */ (err).code) : "";
    if (code === "23505") {
      throw new AppError(409, "ALREADY_APPLIED", "You have already applied to this internship");
    }
    throw err;
  }
}

/**
 * @param {string} studentId
 */
export async function listApplicationsForStudent(studentId) {
  const { rows } = await query(
    `SELECT a.id, a.student_id, a.internship_id, a.cv_file_id, a.cover_letter, a.availability,
            a.status, a.applied_at, a.updated_at, a.company_message, a.company_message_at,
            i.title AS internship_title, i.company_id,
            c.name AS company_name, cf.file_name AS cv_file_name,
            false AS is_coordinator_recommendation
     FROM applications a
     JOIN internships i ON i.id = a.internship_id
     JOIN companies c ON c.id = i.company_id
     LEFT JOIN cv_files cf ON cf.id = a.cv_file_id
     WHERE a.student_id = $1
     UNION ALL
     SELECT r.id, r.student_id, NULL::uuid AS internship_id, r.cv_file_id,
            r.cover_letter, NULL::text AS availability, r.status,
            r.created_at AS applied_at, r.updated_at,
            NULL::text AS company_message, NULL::timestamptz AS company_message_at,
            'Coordinator recommendation'::text AS internship_title,
            r.company_id, c.name AS company_name, cf.file_name AS cv_file_name,
            true AS is_coordinator_recommendation
     FROM coordinator_company_recommendations r
     JOIN companies c ON c.id = r.company_id
     LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
     WHERE r.student_id = $1
     ORDER BY applied_at DESC`,
    [studentId]
  );
  return rows;
}

/**
 * @param {string|undefined} companyId
 * @param {boolean} [isAdmin]
 */
export async function listApplicationsForCompany(companyId, isAdmin = false) {
  const scopedAppsSql = `SELECT a.id, a.student_id, a.internship_id, a.cv_file_id, a.cover_letter, a.availability,
          a.status, a.applied_at, a.updated_at, a.company_message, a.company_message_at,
          i.title AS internship_title, i.company_id,
          u.display_name AS student_display_name, u.email AS student_email,
          cf.file_name AS cv_file_name,
          s.program AS student_program, s.gpa AS student_gpa, s.study_year AS student_study_year,
          false AS is_coordinator_recommendation
   FROM applications a
   JOIN internships i ON i.id = a.internship_id
   JOIN students s ON s.id = a.student_id
   JOIN users u ON u.id = s.user_id
   LEFT JOIN cv_files cf ON cf.id = a.cv_file_id
   WHERE i.company_id = $1
   UNION ALL
   SELECT r.id, r.student_id, NULL::uuid AS internship_id, r.cv_file_id, r.cover_letter, NULL::text,
          r.status, r.created_at AS applied_at, r.updated_at,
          r.company_message, r.company_message_at,
          'Coordinator recommendation'::text AS internship_title, r.company_id,
          u.display_name AS student_display_name, u.email AS student_email,
          cf.file_name AS cv_file_name,
          s.program AS student_program, s.gpa AS student_gpa, s.study_year AS student_study_year,
          true AS is_coordinator_recommendation
   FROM coordinator_company_recommendations r
   JOIN students s ON s.id = r.student_id
   JOIN users u ON u.id = s.user_id
   LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
   WHERE r.company_id = $1
   ORDER BY applied_at DESC`;
  const globalSql = `SELECT a.id, a.student_id, a.internship_id, a.cv_file_id, a.cover_letter, a.availability,
          a.status, a.applied_at, a.updated_at, a.company_message, a.company_message_at,
          i.title AS internship_title, i.company_id,
          u.display_name AS student_display_name, u.email AS student_email,
          cf.file_name AS cv_file_name,
          s.program AS student_program, s.gpa AS student_gpa, s.study_year AS student_study_year,
          false AS is_coordinator_recommendation
   FROM applications a
   JOIN internships i ON i.id = a.internship_id
   JOIN students s ON s.id = a.student_id
   JOIN users u ON u.id = s.user_id
   LEFT JOIN cv_files cf ON cf.id = a.cv_file_id
   UNION ALL
   SELECT r.id, r.student_id, NULL::uuid, r.cv_file_id, r.cover_letter, NULL::text,
          r.status, r.created_at, r.updated_at,
          r.company_message, r.company_message_at,
          'Coordinator recommendation', r.company_id,
          u.display_name, u.email, cf.file_name,
          s.program, s.gpa, s.study_year, true
   FROM coordinator_company_recommendations r
   JOIN students s ON s.id = r.student_id
   JOIN users u ON u.id = s.user_id
   LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
   ORDER BY applied_at DESC`;
  const { rows } = isAdmin ? await query(globalSql) : await query(scopedAppsSql, [companyId]);
  return rows;
}

/**
 * Company-visible student profile for applicants that have applied to the company
 * or were recommended by a university coordinator.
 * @param {string} companyId
 * @param {string} studentId
 */
export async function getApplicantStudentProfileForCompany(companyId, studentId) {
  const { rows } = await query(
    `SELECT s.id,
            s.program,
            s.graduation_year,
            s.gpa,
            s.study_year,
            s.image,
            s.preferred_location,
            s.career_interests_keywords,
            u.display_name,
            u.email,
            uni.name AS university_name,
            uni.city AS university_city,
            uni.country AS university_country,
            (
              (SELECT COUNT(*)::int
               FROM applications a
               JOIN internships i ON i.id = a.internship_id
               WHERE a.student_id = s.id AND i.company_id = $2::uuid)
              +
              (SELECT COUNT(*)::int
               FROM coordinator_company_recommendations r
               WHERE r.student_id = s.id AND r.company_id = $2::uuid)
            ) AS applications_count,
            GREATEST(
              (SELECT MAX(a.applied_at)
               FROM applications a
               JOIN internships i ON i.id = a.internship_id
               WHERE a.student_id = s.id AND i.company_id = $2::uuid),
              (SELECT MAX(r.created_at)
               FROM coordinator_company_recommendations r
               WHERE r.student_id = s.id AND r.company_id = $2::uuid)
            ) AS last_applied_at
     FROM students s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN universities uni ON uni.id = s.university_id
     WHERE s.id = $1::uuid
       AND (
         EXISTS (
           SELECT 1
           FROM applications a
           JOIN internships i ON i.id = a.internship_id
           WHERE a.student_id = s.id AND i.company_id = $2::uuid
         )
         OR EXISTS (
           SELECT 1
           FROM coordinator_company_recommendations r
           WHERE r.student_id = s.id AND r.company_id = $2::uuid
         )
       )`,
    [studentId, companyId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Student profile not found for this company");
  }
  return rows[0];
}

const APPLICATION_DETAILS_SELECT = `
  SELECT a.id AS application_id,
         a.status AS application_status,
         a.cover_letter,
         a.availability,
         a.applied_at,
         a.updated_at AS application_updated_at,
         a.company_message,
         a.company_message_at,
         a.cv_file_id,
         i.id AS internship_id,
         i.title AS internship_title,
         cf.file_name AS cv_file_name,
         cf.storage_key AS cv_storage_key,
         cf.mime_type AS cv_mime_type,
         s.id AS student_id,
         s.program,
         s.graduation_year,
         s.gpa,
         s.study_year,
         s.image,
         s.preferred_location,
         s.career_interests_keywords,
         u.display_name,
         u.email,
         u.id AS student_user_id,
         uni.name AS university_name,
         uni.city AS university_city,
         uni.country AS university_country,
         (
           (SELECT COUNT(*)::int
            FROM applications a2
            JOIN internships i2 ON i2.id = a2.internship_id
            WHERE a2.student_id = s.id AND i2.company_id = $2::uuid)
           +
           (SELECT COUNT(*)::int
            FROM coordinator_company_recommendations r2
            WHERE r2.student_id = s.id AND r2.company_id = $2::uuid)
         ) AS applications_count,
         false AS is_coordinator_recommendation
  FROM applications a
  JOIN internships i ON i.id = a.internship_id
  JOIN students s ON s.id = a.student_id
  JOIN users u ON u.id = s.user_id
  LEFT JOIN universities uni ON uni.id = s.university_id
  LEFT JOIN cv_files cf ON cf.id = a.cv_file_id
  WHERE a.id = $1::uuid
    AND i.company_id = $2::uuid`;

const COORDINATOR_RECOMMENDATION_DETAILS_SELECT = `
  SELECT r.id AS application_id,
         r.status AS application_status,
         r.cover_letter,
         NULL::text AS availability,
         r.created_at AS applied_at,
         r.updated_at AS application_updated_at,
         r.company_message,
         r.company_message_at,
         r.cv_file_id,
         NULL::uuid AS internship_id,
         'Coordinator recommendation'::text AS internship_title,
         cf.file_name AS cv_file_name,
         cf.storage_key AS cv_storage_key,
         cf.mime_type AS cv_mime_type,
         s.id AS student_id,
         s.program,
         s.graduation_year,
         s.gpa,
         s.study_year,
         s.image,
         s.preferred_location,
         s.career_interests_keywords,
         u.display_name,
         u.email,
         u.id AS student_user_id,
         uni.name AS university_name,
         uni.city AS university_city,
         uni.country AS university_country,
         (
           (SELECT COUNT(*)::int
            FROM applications a2
            JOIN internships i2 ON i2.id = a2.internship_id
            WHERE a2.student_id = s.id AND i2.company_id = $2::uuid)
           +
           (SELECT COUNT(*)::int
            FROM coordinator_company_recommendations r2
            WHERE r2.student_id = s.id AND r2.company_id = $2::uuid)
         ) AS applications_count,
         true AS is_coordinator_recommendation
  FROM coordinator_company_recommendations r
  JOIN students s ON s.id = r.student_id
  JOIN users u ON u.id = s.user_id
  LEFT JOIN universities uni ON uni.id = s.university_id
  LEFT JOIN cv_files cf ON cf.id = r.cv_file_id
  WHERE r.id = $1::uuid
    AND r.company_id = $2::uuid`;

/**
 * Company-visible student profile plus a specific application submission.
 * @param {string} companyId
 * @param {string} applicationId
 */
export async function getApplicationDetailsForCompany(companyId, applicationId) {
  const { rows: appRows } = await query(APPLICATION_DETAILS_SELECT, [applicationId, companyId]);
  if (appRows.length > 0) {
    return appRows[0];
  }

  const { rows: recRows } = await query(COORDINATOR_RECOMMENDATION_DETAILS_SELECT, [
    applicationId,
    companyId,
  ]);
  if (recRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Application not found for this company");
  }
  return recRows[0];
}

/**
 * Resolve CV file on disk for a company-visible application or coordinator recommendation.
 * @param {string} companyId
 * @param {string} applicationId
 */
export async function getApplicationCvDownloadForCompany(companyId, applicationId) {
  const details = await getApplicationDetailsForCompany(companyId, applicationId);
  const cvFileId = details.cv_file_id ? String(details.cv_file_id) : "";
  if (!cvFileId) {
    throw new AppError(404, "NOT_FOUND", "No CV attached to this application");
  }
  return getCvFileDiskPathForDownload(String(details.student_id), cvFileId);
}

function normalizeCompanyMessage(value) {
  const msg = String(value ?? "").trim();
  return msg ? msg.slice(0, 2000) : null;
}

const STATUS_MAIL_SUBJECTS = {
  [APPLICATION_STATUS.INTERVIEW_SCHEDULED]: "Interview scheduled",
  [APPLICATION_STATUS.ACCEPTED]: "Application accepted",
  [APPLICATION_STATUS.REJECTED]: "Application update",
};

/**
 * @param {object} sender
 * @param {string} studentUserId
 * @param {string} status
 * @param {string} contextTitle
 * @param {string|null} companyMessage
 */
async function maybeSendApplicationStatusMail(sender, studentUserId, status, contextTitle, companyMessage) {
  const body = normalizeCompanyMessage(companyMessage);
  if (!body || !studentUserId || !sender?.id) return;
  const subjectBase = STATUS_MAIL_SUBJECTS[status] || "Application update";
  const subject = `${subjectBase}: ${contextTitle || "your application"}`;
  const mailBody = `${subjectBase} for ${contextTitle || "your application"}.\n\n${body}`;
  try {
    await sendMessage(sender, {
      recipientUserId: studentUserId,
      subject: subject.slice(0, 240),
      body: mailBody,
    });
  } catch {
    /* status update should succeed even if internal mail fails */
  }
}

/**
 * @param {string} applicationId
 * @param {string} status
 * @param {{ id: string, role: string, studentId?: string, companyId?: string }} user
 * @param {string|null|undefined} [companyMessage]
 */
export async function updateApplicationStatus(applicationId, status, user, companyMessage = null) {
  const { rows } = await query(
    `SELECT a.*, i.company_id, i.title AS internship_title, s.user_id AS student_user_id
     FROM applications a
     JOIN internships i ON i.id = a.internship_id
     JOIN students s ON s.id = a.student_id
     WHERE a.id = $1`,
    [applicationId]
  );

  if (rows.length > 0) {
    const app = rows[0];
    return updateRegularApplicationStatus(app, applicationId, status, user, companyMessage);
  }

  const { rows: recRows } = await query(
    `SELECT r.*, s.user_id AS student_user_id
     FROM coordinator_company_recommendations r
     JOIN students s ON s.id = r.student_id
     WHERE r.id = $1`,
    [applicationId]
  );
  if (recRows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Application not found");
  }

  return updateCoordinatorRecommendationStatus(recRows[0], applicationId, status, user, companyMessage);
}

/**
 * @param {import('pg').QueryResultRow} app
 */
async function updateRegularApplicationStatus(app, applicationId, status, user, companyMessage) {
  if (user.role === USER_ROLES.STUDENT) {
    if (!user.studentId || app.student_id !== user.studentId) {
      throw new AppError(403, "FORBIDDEN", "Not your application");
    }
    if (status !== APPLICATION_STATUS.WITHDRAWN) {
      throw new AppError(400, "INVALID_STATUS", "Students may only set status to WITHDRAWN");
    }
    if (![APPLICATION_STATUS.PENDING, APPLICATION_STATUS.INTERVIEW_SCHEDULED].includes(app.status)) {
      throw new AppError(400, "INVALID_TRANSITION", "Cannot withdraw from this state");
    }
    await notifyApplicationStatusChanged(applicationId, status, app.status);
    await query(`DELETE FROM applications WHERE id = $1`, [applicationId]);
    return { id: applicationId, status: APPLICATION_STATUS.WITHDRAWN };
  }

  if (user.role === USER_ROLES.COMPANY) {
    if (!user.companyId || app.company_id !== user.companyId) {
      throw new AppError(403, "FORBIDDEN", "Not authorized for this application");
    }
    const cur = app.status;
    const allowed =
      (cur === APPLICATION_STATUS.PENDING &&
        (status === APPLICATION_STATUS.INTERVIEW_SCHEDULED ||
          status === APPLICATION_STATUS.ACCEPTED ||
          status === APPLICATION_STATUS.REJECTED)) ||
      (cur === APPLICATION_STATUS.INTERVIEW_SCHEDULED &&
        (status === APPLICATION_STATUS.ACCEPTED || status === APPLICATION_STATUS.REJECTED));
    if (!allowed) {
      throw new AppError(400, "INVALID_TRANSITION", "This status change is not allowed for companies");
    }
    if (status === APPLICATION_STATUS.ACCEPTED) {
      await query(
        `INSERT INTO internship_placements (application_id) VALUES ($1) ON CONFLICT (application_id) DO NOTHING`,
        [applicationId]
      );
    }
    const msg = normalizeCompanyMessage(companyMessage);
    const updated = await saveApplicationStatus(applicationId, status, msg);
    await maybeSendApplicationStatusMail(
      user,
      String(app.student_user_id),
      status,
      app.internship_title || "internship application",
      msg
    );
    await notifyApplicationStatusChanged(applicationId, status, app.status);
    return updated;
  }

  throw new AppError(403, "FORBIDDEN", "Role cannot update application status this way");
}

/**
 * @param {import('pg').QueryResultRow} rec
 */
async function updateCoordinatorRecommendationStatus(rec, recommendationId, status, user, companyMessage) {
  if (user.role !== USER_ROLES.COMPANY) {
    throw new AppError(403, "FORBIDDEN", "Only companies can update coordinator recommendations");
  }
  if (!user.companyId || rec.company_id !== user.companyId) {
    throw new AppError(403, "FORBIDDEN", "Not authorized for this recommendation");
  }

  const cur = rec.status;
  const allowed =
    (cur === APPLICATION_STATUS.PENDING &&
      (status === APPLICATION_STATUS.INTERVIEW_SCHEDULED ||
        status === APPLICATION_STATUS.ACCEPTED ||
        status === APPLICATION_STATUS.REJECTED)) ||
    (cur === APPLICATION_STATUS.INTERVIEW_SCHEDULED &&
      (status === APPLICATION_STATUS.ACCEPTED || status === APPLICATION_STATUS.REJECTED));
  if (!allowed) {
    throw new AppError(400, "INVALID_TRANSITION", "This status change is not allowed for companies");
  }

  const msg = normalizeCompanyMessage(companyMessage);
  const updated = await saveCoordinatorRecommendationStatus(recommendationId, status, msg);
  if (status === APPLICATION_STATUS.ACCEPTED) {
    await query(
      `INSERT INTO internship_placements (recommendation_id)
       VALUES ($1::uuid)
       ON CONFLICT (recommendation_id) DO NOTHING`,
      [recommendationId]
    );
  }
  await maybeSendApplicationStatusMail(
    user,
    String(rec.student_user_id),
    status,
    "coordinator recommendation",
    msg
  );
  await notifyCoordinatorRecommendationStatusChanged(recommendationId, status, cur);
  return updated;
}

/**
 * @param {string} applicationId
 * @param {{ id: string, role: string, companyId?: string }} user
 * @param {string} companyMessage
 */
export async function updateApplicationCompanyMessage(applicationId, user, companyMessage) {
  const { rows } = await query(
    `SELECT a.*, i.company_id
     FROM applications a
     JOIN internships i ON i.id = a.internship_id
     WHERE a.id = $1`,
    [applicationId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Application not found");
  }
  const app = rows[0];

  if (user.role === USER_ROLES.COMPANY || user.role === USER_ROLES.INTERNSHIP_COORDINATOR) {
    if (!user.companyId || app.company_id !== user.companyId) {
      throw new AppError(403, "FORBIDDEN", "Not authorized for this application");
    }
  } else {
    throw new AppError(403, "FORBIDDEN", "Not authorized to update interview details");
  }

  if (app.status !== APPLICATION_STATUS.INTERVIEW_SCHEDULED) {
    throw new AppError(400, "INVALID_STATE", "Interview details can only be updated while interview is scheduled");
  }

  const msg = normalizeCompanyMessage(companyMessage);
  if (!msg) {
    throw new AppError(400, "VALIDATION_ERROR", "Message is required");
  }

  const updated = await saveApplicationStatus(applicationId, app.status, msg);
  await notifyInterviewDetailsUpdated(applicationId);
  return updated;
}

async function saveApplicationStatus(id, status, companyMessage = null) {
  if (companyMessage) {
    const { rows } = await query(
      `UPDATE applications
       SET status = $1,
           company_message = $2,
           company_message_at = now(),
           updated_at = now()
       WHERE id = $3
       RETURNING *`,
      [status, companyMessage, id]
    );
    return rows[0];
  }
  const { rows } = await query(
    `UPDATE applications SET status = $1, updated_at = now() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return rows[0];
}

async function saveCoordinatorRecommendationStatus(id, status, companyMessage = null) {
  if (companyMessage) {
    const { rows } = await query(
      `UPDATE coordinator_company_recommendations
       SET status = $1,
           company_message = $2,
           company_message_at = now(),
           updated_at = now()
       WHERE id = $3
       RETURNING *`,
      [status, companyMessage, id]
    );
    return rows[0];
  }
  const { rows } = await query(
    `UPDATE coordinator_company_recommendations SET status = $1, updated_at = now() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return rows[0];
}
