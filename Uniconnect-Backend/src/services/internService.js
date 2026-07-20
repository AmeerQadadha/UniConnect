import { query, withTransaction } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword } from "../utils/password.js";
import {
  notifyAssignmentCreated,
  notifyAssignmentsCreatedBulk,
  notifyAssignmentSubmitted,
  notifyAssignmentSubmissionsClosed,
  notifyAttendanceRecorded,
  notifyAttendanceRecordedBulk,
  notifyInternCoordinatorCreated,
  notifyPlacementCompleted,
  notifyPlacementMarkSet,
  notifyProgressNotesUpdated,
} from "./notificationEvents.js";

const PLACEMENT_LINKS = `
  LEFT JOIN applications a ON a.id = ip.application_id
  LEFT JOIN coordinator_company_recommendations rec ON rec.id = ip.recommendation_id
  LEFT JOIN internships i ON i.id = a.internship_id
  JOIN students s ON s.id = COALESCE(a.student_id, rec.student_id)
  JOIN companies c ON c.id = COALESCE(i.company_id, rec.company_id)
`;

const ATTENDANCE_REVISION_JOIN = `
  LEFT JOIN LATERAL (
    SELECT rev.previous_status, rev.previous_notes, rev.revised_at
    FROM internship_attendance_record_revisions rev
    WHERE rev.attendance_record_id = ar.id
    ORDER BY rev.revised_at DESC
    LIMIT 1
  ) latest_rev ON true
`;

/**
 * @param {string} studentId
 */
export async function getActivePlacement(studentId) {
  const { rows } = await query(
    `SELECT ip.id, ip.application_id, ip.recommendation_id, ip.start_date, ip.end_date, ip.status, ip.progress_notes,
            ip.created_at, ip.updated_at,
            ip.ritaj_proof_document_id, ip.ritaj_proof_submitted_at,
            rd.file_name AS ritaj_proof_file_name, rd.mime_type AS ritaj_proof_mime_type,
            ip.progress_report_1_submitted_at,
            ip.progress_report_2_submitted_at,
            ip.progress_report_3_submitted_at,
            COALESCE(i.title, 'Internship at ' || c.name) AS internship_title,
            COALESCE(i.description, '') AS internship_description,
            COALESCE(i.location, c.location) AS location,
            COALESCE(i.internship_type, 'ONSITE') AS internship_type,
            COALESCE(i.company_id, rec.company_id) AS company_id,
            i.university_id,
            c.name AS company_name, c.image AS company_image,
            s.id AS student_id
     FROM internship_placements ip
     ${PLACEMENT_LINKS}
     LEFT JOIN internship_documents rd ON rd.id = ip.ritaj_proof_document_id
     WHERE s.id = $1::uuid AND ip.status = 'active'
     ORDER BY ip.created_at DESC
     LIMIT 1`,
    [studentId]
  );
  return rows[0] || null;
}

/**
 * @param {string} placementId
 */
export async function getPlacementAttendance(placementId) {
  const { rows } = await query(
    `SELECT ar.id, ar.placement_id, ar.attendance_date, ar.status, ar.notes, ar.created_at, ar.updated_at,
            ar.recorded_by_user_id, u.display_name AS recorded_by_name, u.role AS recorded_by_role,
            d.id AS document_id, d.file_name AS document_name, d.mime_type AS document_mime_type,
            d.file_size_bytes AS document_size,
            latest_rev.previous_status, latest_rev.previous_notes, latest_rev.revised_at AS previous_revised_at
     FROM internship_attendance_records ar
     JOIN users u ON u.id = ar.recorded_by_user_id
     LEFT JOIN internship_documents d ON d.id = ar.document_id
     ${ATTENDANCE_REVISION_JOIN}
     WHERE ar.placement_id = $1
     ORDER BY ar.attendance_date DESC, ar.created_at DESC`,
    [placementId]
  );
  return rows;
}

/**
 * @param {string} placementId
 * @param {string|null} studentId
 */
export async function getPlacementAssignments(placementId, studentId = null) {
  const { rows } = await query(
    `SELECT ia.id, ia.placement_id, ia.title, ia.details, ia.due_date, ia.created_at,
            ia.submissions_closed_at,
            ia.created_by_user_id, cu.display_name AS created_by_name, cu.role AS created_by_role,
            ad.id AS attachment_id, ad.file_name AS attachment_name, ad.mime_type AS attachment_mime_type,
            ad.file_size_bytes AS attachment_size,
            sub.id AS submission_id, sub.notes AS submission_notes, sub.submitted_at, sub.updated_at,
            sub.student_id AS submission_student_id,
            su.display_name AS submission_student_name,
            sd.id AS submission_attachment_id, sd.file_name AS submission_attachment_name,
            sd.mime_type AS submission_attachment_mime_type, sd.file_size_bytes AS submission_attachment_size
     FROM internship_assignments ia
     JOIN users cu ON cu.id = ia.created_by_user_id
     LEFT JOIN internship_documents ad ON ad.id = ia.document_id
     LEFT JOIN internship_assignment_submissions sub
       ON sub.assignment_id = ia.id
      AND ($2::uuid IS NULL OR sub.student_id = $2::uuid)
     LEFT JOIN students ss ON ss.id = sub.student_id
     LEFT JOIN users su ON su.id = ss.user_id
     LEFT JOIN internship_documents sd ON sd.id = sub.document_id
     WHERE ia.placement_id = $1
     ORDER BY ia.created_at DESC`,
    [placementId, studentId]
  );
  return rows;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string, studentId?: string, companyId?: string, universityId?: string }} user
 */
export async function assertPlacementAccess(placementId, user) {
  const { rows } = await query(
    `SELECT ip.id AS placement_id,
            COALESCE(a.student_id, rec.student_id) AS student_id,
            COALESCE(i.company_id, rec.company_id) AS company_id,
            i.university_id,
            s.university_id AS student_university_id
     FROM internship_placements ip
     ${PLACEMENT_LINKS}
     WHERE ip.id = $1::uuid`,
    [placementId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Placement not found");
  }
  const ctx = rows[0];
  const allowed =
    (user.role === USER_ROLES.STUDENT && user.studentId && user.studentId === ctx.student_id) ||
    (user.role === USER_ROLES.COMPANY && user.companyId && user.companyId === ctx.company_id) ||
    (user.role === USER_ROLES.INTERNSHIP_COORDINATOR && user.companyId && user.companyId === ctx.company_id) ||
    (user.role === USER_ROLES.UNIVERSITY_COORDINATOR &&
      user.universityId &&
      (user.universityId === ctx.university_id || user.universityId === ctx.student_university_id));
  if (!allowed) {
    throw new AppError(403, "FORBIDDEN", "You do not have access to this internship placement");
  }
  return ctx;
}

/**
 * @param {string} assignmentId
 */
export async function getAssignmentById(assignmentId) {
  const { rows } = await query(
    `SELECT ia.id, ia.placement_id, ia.submissions_closed_at,
            COALESCE(a.student_id, rec.student_id) AS student_id,
            COALESCE(i.company_id, rec.company_id) AS company_id,
            i.university_id
     FROM internship_assignments ia
     JOIN internship_placements ip ON ip.id = ia.placement_id
     ${PLACEMENT_LINKS}
     WHERE ia.id = $1::uuid`,
    [assignmentId]
  );
  return rows[0] || null;
}

/**
 * @param {import('pg').PoolClient} client
 * @param {object} p
 * @param {string} p.placementId
 * @param {string} p.userId
 * @param {string} p.userRole
 * @param {"ATTENDANCE"|"ASSIGNMENT"|"SUBMISSION"} p.purpose
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} p.file
 */
async function createDocument(client, { placementId, userId, userRole, purpose, file }) {
  if (!file || !file.buffer) return null;
  const mime = String(file.mimetype || "").toLowerCase();
  if (!mime.includes("pdf")) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only PDF files are allowed");
  }
  const safeName = String(file.originalname || "document.pdf")
    .replace(/[^\w.\-()+ ]/g, "_")
    .slice(0, 500);
  const { rows } = await client.query(
    `INSERT INTO internship_documents
        (placement_id, uploaded_by_user_id, uploaded_by_role, purpose, file_name, mime_type, file_size_bytes, file_data)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [placementId, userId, userRole, purpose, safeName || "document.pdf", mime || "application/pdf", file.size ?? null, file.buffer]
  );
  return rows[0]?.id || null;
}

/**
 * @param {import('pg').PoolClient} client
 * @param {object} p
 * @param {string} p.placementId
 * @param {string} p.userId
 * @param {string} p.userRole
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} p.file
 */
async function createRitajProofDocument(client, { placementId, userId, userRole, file }) {
  if (!file || !file.buffer) {
    throw new AppError(400, "VALIDATION_ERROR", "Proof file is required");
  }
  const mime = String(file.mimetype || "").toLowerCase();
  const name = String(file.originalname || "").toLowerCase();
  const isPdf = mime.includes("pdf") || name.endsWith(".pdf");
  const isImage = mime.startsWith("image/") || /\.(png|jpe?g|gif|webp)$/.test(name);
  if (!isPdf && !isImage) {
    throw new AppError(400, "INVALID_FILE_TYPE", "Only PDF or image files are allowed");
  }
  const defaultName = isPdf ? "ritaj-proof.pdf" : "ritaj-proof.png";
  const safeName = String(file.originalname || defaultName)
    .replace(/[^\w.\-()+ ]/g, "_")
    .slice(0, 500);
  const { rows } = await client.query(
    `INSERT INTO internship_documents
        (placement_id, uploaded_by_user_id, uploaded_by_role, purpose, file_name, mime_type, file_size_bytes, file_data)
     VALUES ($1, $2, $3, 'RITAJ_PROOF', $4, $5, $6, $7)
     RETURNING id, file_name, mime_type, created_at`,
    [placementId, userId, userRole, safeName || defaultName, mime || (isPdf ? "application/pdf" : "image/png"), file.size ?? null, file.buffer]
  );
  return rows[0] || null;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string }} user
 * @param {{ attendanceDate?: string, status: string, notes?: string }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function createAttendanceRecord(placementId, user, body, file) {
  const status = String(body.status || "").toUpperCase().trim();
  const allowed = new Set(["PRESENT", "LATE", "ABSENT", "EXCUSED"]);
  if (!allowed.has(status)) {
    throw new AppError(400, "INVALID_ATTENDANCE_STATUS", "status must be PRESENT, LATE, ABSENT, or EXCUSED");
  }
  const date = body.attendanceDate ? String(body.attendanceDate).slice(0, 10) : null;
  return withTransaction(async (client) => {
    const { rows: existingRows } = await client.query(
      `SELECT id FROM internship_attendance_records
       WHERE placement_id = $1::uuid AND attendance_date = COALESCE($2::date, CURRENT_DATE)
       LIMIT 1`,
      [placementId, date]
    );
    if (existingRows.length > 0) {
      throw new AppError(
        409,
        "ATTENDANCE_ALREADY_RECORDED",
        "Attendance is already recorded for this date. Use Edit in attendance history to adjust it."
      );
    }
    const documentId = await createDocument(client, {
      placementId,
      userId: user.id,
      userRole: user.role,
      purpose: "ATTENDANCE",
      file,
    });
    const notes = body.notes == null ? null : String(body.notes).trim().slice(0, 4000);
    const { rows } = await client.query(
      `INSERT INTO internship_attendance_records
          (placement_id, attendance_date, status, notes, recorded_by_user_id, document_id)
       VALUES ($1, COALESCE($2::date, CURRENT_DATE), $3, $4, $5, $6)
       RETURNING *`,
      [placementId, date, status, notes, user.id, documentId]
    );
    const record = rows[0];
    await notifyAttendanceRecorded(placementId, status);
    return record;
  });
}

/**
 * Record attendance for selected active placements at the coordinator's company.
 * @param {string} userId
 * @param {{ id: string, role: string }} user
 * @param {{ attendanceDate?: string, status: string, notes?: string, placementIds?: string[] }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function createCompanyWideAttendance(userId, user, body, file) {
  const status = String(body.status || "").toUpperCase().trim();
  const allowed = new Set(["PRESENT", "LATE", "ABSENT", "EXCUSED"]);
  if (!allowed.has(status)) {
    throw new AppError(400, "INVALID_ATTENDANCE_STATUS", "status must be PRESENT, LATE, ABSENT, or EXCUSED");
  }
  const placements = await getPlacementsForCompanyCoordinator(userId);
  const activeById = new Map(
    placements.filter((p) => p.status === "active").map((p) => [String(p.id), p])
  );
  if (activeById.size === 0) {
    throw new AppError(400, "NO_PLACEMENTS", "No active internship students at your company");
  }

  const rawIds = body.placementIds;
  const placementIds = Array.isArray(rawIds)
    ? rawIds.map((id) => String(id))
    : rawIds
      ? [String(rawIds)]
      : [];
  if (placementIds.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Select at least one student");
  }

  const targetPlacements = [];
  for (const id of placementIds) {
    const placement = activeById.get(id);
    if (!placement) {
      throw new AppError(400, "INVALID_PLACEMENT", "One or more selected students are invalid or inactive");
    }
    targetPlacements.push(placement);
  }

  const date = body.attendanceDate ? String(body.attendanceDate).slice(0, 10) : null;
  const notes = body.notes == null ? null : String(body.notes).trim().slice(0, 4000);

  const { rows: existingRows } = await query(
    `SELECT placement_id FROM internship_attendance_records
     WHERE placement_id = ANY($1::uuid[])
       AND attendance_date = COALESCE($2::date, CURRENT_DATE)`,
    [placementIds, date]
  );
  const existingSet = new Set(existingRows.map((row) => String(row.placement_id)));
  const toCreate = targetPlacements.filter((placement) => !existingSet.has(String(placement.id)));
  if (toCreate.length === 0) {
    throw new AppError(
      409,
      "ATTENDANCE_ALREADY_RECORDED",
      "Attendance is already recorded for all selected students on this date. Use Edit in attendance history to adjust it."
    );
  }

  return withTransaction(async (client) => {
    const created = [];
    for (const placement of toCreate) {
      const documentId = await createDocument(client, {
        placementId: placement.id,
        userId: user.id,
        userRole: user.role,
        purpose: "ATTENDANCE",
        file,
      });
      const { rows } = await client.query(
        `INSERT INTO internship_attendance_records
            (placement_id, attendance_date, status, notes, recorded_by_user_id, document_id)
         VALUES ($1, COALESCE($2::date, CURRENT_DATE), $3, $4, $5, $6)
         RETURNING id, placement_id, attendance_date, status, notes, created_at`,
        [placement.id, date, status, notes, user.id, documentId]
      );
      created.push(rows[0]);
    }
    const result = {
      created: created.length,
      skipped: targetPlacements.length - toCreate.length,
      records: created,
    };
    await notifyAttendanceRecordedBulk(
      toCreate.map((p) => p.id),
      status
    );
    return result;
  });
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string }} user
 * @param {{ title?: string, details?: string, dueDate?: string }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function createAssignment(placementId, user, body, file) {
  const title = String(body.title || "").trim();
  if (!title) {
    throw new AppError(400, "VALIDATION_ERROR", "title is required");
  }
  return withTransaction(async (client) => {
    const documentId = await createDocument(client, {
      placementId,
      userId: user.id,
      userRole: user.role,
      purpose: "ASSIGNMENT",
      file,
    });
    const details = body.details == null ? null : String(body.details).trim().slice(0, 8000);
    const dueDate = body.dueDate ? String(body.dueDate).slice(0, 10) : null;
    const { rows } = await client.query(
      `INSERT INTO internship_assignments
          (placement_id, title, details, due_date, created_by_user_id, document_id)
       VALUES ($1, $2, $3, $4::date, $5, $6)
       RETURNING *`,
      [placementId, title.slice(0, 500), details, dueDate, user.id, documentId]
    );
    const assignment = rows[0];
    await notifyAssignmentCreated(placementId, assignment.title);
    return assignment;
  });
}

/**
 * Create the same assignment for every active placement at the coordinator's university.
 * @param {string} userId
 * @param {{ id: string, role: string, universityId?: string }} user
 * @param {{ title?: string, details?: string, dueDate?: string }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function createUniversityWideAssignments(userId, user, body, file) {
  const title = String(body.title || "").trim();
  if (!title) {
    throw new AppError(400, "VALIDATION_ERROR", "title is required");
  }
  const placements = await getPlacementsForUniCoordinator(userId);
  const activePlacements = placements.filter((p) => p.status === "active");
  if (activePlacements.length === 0) {
    throw new AppError(400, "NO_PLACEMENTS", "No active internship students at your university");
  }
  const details = body.details == null ? null : String(body.details).trim().slice(0, 8000);
  const dueDate = body.dueDate ? String(body.dueDate).slice(0, 10) : null;

  return withTransaction(async (client) => {
    const created = [];
    for (const placement of activePlacements) {
      const documentId = await createDocument(client, {
        placementId: placement.id,
        userId: user.id,
        userRole: user.role,
        purpose: "ASSIGNMENT",
        file,
      });
      const { rows } = await client.query(
        `INSERT INTO internship_assignments
            (placement_id, title, details, due_date, created_by_user_id, document_id)
         VALUES ($1, $2, $3, $4::date, $5, $6)
         RETURNING id, placement_id, title, due_date, created_at`,
        [placement.id, title.slice(0, 500), details, dueDate, user.id, documentId]
      );
      created.push(rows[0]);
    }
    const result = { created: created.length, assignments: created };
    await notifyAssignmentsCreatedBulk(
      activePlacements.map((p) => p.id),
      title.slice(0, 500)
    );
    return result;
  });
}

/**
 * Create the same assignment for selected active placements at the coordinator's company.
 * @param {string} userId
 * @param {{ id: string, role: string }} user
 * @param {{ title?: string, details?: string, dueDate?: string, placementIds?: string[] }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function createCompanyWideAssignments(userId, user, body, file) {
  const title = String(body.title || "").trim();
  if (!title) {
    throw new AppError(400, "VALIDATION_ERROR", "title is required");
  }
  const placements = await getPlacementsForCompanyCoordinator(userId);
  const activeById = new Map(
    placements.filter((p) => p.status === "active").map((p) => [String(p.id), p])
  );
  if (activeById.size === 0) {
    throw new AppError(400, "NO_PLACEMENTS", "No active internship students at your company");
  }

  const rawIds = body.placementIds;
  const placementIds = Array.isArray(rawIds)
    ? rawIds.map((id) => String(id))
    : rawIds
      ? [String(rawIds)]
      : [];
  if (placementIds.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Select at least one student");
  }

  const targetPlacements = [];
  for (const id of placementIds) {
    const placement = activeById.get(id);
    if (!placement) {
      throw new AppError(400, "INVALID_PLACEMENT", "One or more selected students are invalid or inactive");
    }
    targetPlacements.push(placement);
  }

  const details = body.details == null ? null : String(body.details).trim().slice(0, 8000);
  const dueDate = body.dueDate ? String(body.dueDate).slice(0, 10) : null;

  return withTransaction(async (client) => {
    const created = [];
    for (const placement of targetPlacements) {
      const documentId = await createDocument(client, {
        placementId: placement.id,
        userId: user.id,
        userRole: user.role,
        purpose: "ASSIGNMENT",
        file,
      });
      const { rows } = await client.query(
        `INSERT INTO internship_assignments
            (placement_id, title, details, due_date, created_by_user_id, document_id)
         VALUES ($1, $2, $3, $4::date, $5, $6)
         RETURNING id, placement_id, title, due_date, created_at`,
        [placement.id, title.slice(0, 500), details, dueDate, user.id, documentId]
      );
      created.push(rows[0]);
    }
    const result = { created: created.length, assignments: created };
    await notifyAssignmentsCreatedBulk(
      targetPlacements.map((p) => p.id),
      title.slice(0, 500)
    );
    return result;
  });
}

/**
 * @param {string} assignmentId
 * @param {string} studentId
 * @param {{ id: string, role: string }} user
 * @param {{ notes?: string }} body
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function submitAssignment(assignmentId, studentId, user, body, file) {
  const assignment = await getAssignmentById(assignmentId);
  if (!assignment) {
    throw new AppError(404, "NOT_FOUND", "Assignment not found");
  }
  if (assignment.student_id !== studentId) {
    throw new AppError(403, "FORBIDDEN", "This assignment is not assigned to you");
  }
  if (assignment.submissions_closed_at) {
    throw new AppError(403, "SUBMISSIONS_CLOSED", "Submissions are closed for this assignment");
  }
  return withTransaction(async (client) => {
    const documentId = await createDocument(client, {
      placementId: assignment.placement_id,
      userId: user.id,
      userRole: user.role,
      purpose: "SUBMISSION",
      file,
    });
    const notes = body.notes == null ? null : String(body.notes).trim().slice(0, 4000);
    const { rows } = await client.query(
      `INSERT INTO internship_assignment_submissions
          (assignment_id, student_id, notes, document_id, submitted_at, updated_at)
       VALUES ($1, $2, $3, $4, now(), now())
       ON CONFLICT (assignment_id, student_id)
       DO UPDATE SET
         notes = EXCLUDED.notes,
         document_id = COALESCE(EXCLUDED.document_id, internship_assignment_submissions.document_id),
         submitted_at = now(),
         updated_at = now()
       RETURNING *`,
      [assignmentId, studentId, notes, documentId]
    );
    const submission = rows[0];
    await notifyAssignmentSubmitted(assignmentId, studentId);
    return submission;
  });
}

/**
 * @param {string} documentId
 * @param {{ role: string, studentId?: string, companyId?: string, universityId?: string }} user
 */
export async function getInternDocumentForUser(documentId, user) {
  const { rows } = await query(
    `SELECT d.id, d.file_name, d.mime_type, d.file_size_bytes, d.file_data, d.placement_id
     FROM internship_documents d
     WHERE d.id = $1`,
    [documentId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Document not found");
  }
  const doc = rows[0];
  await assertPlacementAccess(doc.placement_id, user);
  return doc;
}

/**
 * @param {string} userId
 */
export async function getPlacementsForCompanyCoordinator(userId) {
  const { rows } = await query(
    `SELECT ip.id, ip.status, ip.start_date, ip.end_date, ip.progress_notes,
            ip.completed_at, ip.uni_mark, ip.uni_mark_notes, ip.uni_marked_at,
            ip.created_at,
            COALESCE(i.title, 'Coordinator placement') AS internship_title,
            COALESCE(i.company_id, rec.company_id) AS company_id,
            c.name AS company_name,
            s.id AS student_id,
            u.display_name AS student_name, u.email AS student_email,
            s.program AS student_program, s.image AS student_image
     FROM internship_placements ip
     ${PLACEMENT_LINKS}
     JOIN users u ON u.id = s.user_id
     WHERE COALESCE(i.company_id, rec.company_id) IN (
       SELECT company_id FROM uni_coordinators WHERE user_id = $1 AND company_id IS NOT NULL
       UNION
       SELECT company_id FROM company_users WHERE user_id = $1
     )
     ORDER BY ip.created_at DESC`,
    [userId]
  );
  return rows;
}

/**
 * Attendance records for all placements at the coordinator's company.
 * @param {string} userId
 */
export async function getAttendanceForCompanyCoordinator(userId) {
  const { rows } = await query(
    `SELECT ar.id, ar.placement_id, ar.attendance_date, ar.status, ar.notes, ar.created_at, ar.updated_at,
            d.id AS document_id, d.file_name AS document_name,
            su.display_name AS student_name,
            COALESCE(i.title, 'Coordinator placement') AS internship_title,
            latest_rev.previous_status, latest_rev.previous_notes, latest_rev.revised_at AS previous_revised_at
     FROM internship_attendance_records ar
     JOIN internship_placements ip ON ip.id = ar.placement_id
     ${PLACEMENT_LINKS}
     JOIN users su ON su.id = s.user_id
     LEFT JOIN internship_documents d ON d.id = ar.document_id
     ${ATTENDANCE_REVISION_JOIN}
     WHERE COALESCE(i.company_id, rec.company_id) IN (
       SELECT company_id FROM uni_coordinators WHERE user_id = $1 AND company_id IS NOT NULL
       UNION
       SELECT company_id FROM company_users WHERE user_id = $1
     )
     ORDER BY ar.attendance_date DESC, ar.created_at DESC, su.display_name`,
    [userId]
  );
  return rows;
}

/**
 * @param {string} recordId
 * @param {{ id: string, role: string }} user
 * @param {{ status?: string, notes?: string, attendanceDate?: string }} body
 */
export async function updateAttendanceRecord(recordId, user, body) {
  const status = String(body.status || "").toUpperCase().trim();
  const allowed = new Set(["PRESENT", "LATE", "ABSENT", "EXCUSED"]);
  if (!allowed.has(status)) {
    throw new AppError(400, "INVALID_ATTENDANCE_STATUS", "status must be PRESENT, LATE, ABSENT, or EXCUSED");
  }
  const notes = body.notes == null ? null : String(body.notes).trim().slice(0, 4000);
  const requestedDate = body.attendanceDate ? String(body.attendanceDate).slice(0, 10) : null;
  if (requestedDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    throw new AppError(400, "INVALID_ATTENDANCE_DATE", "attendanceDate must be YYYY-MM-DD");
  }

  return withTransaction(async (client) => {
    const { rows: currentRows } = await client.query(
      `SELECT ar.id, ar.placement_id, ar.attendance_date, ar.status, ar.notes
       FROM internship_attendance_records ar
       JOIN internship_placements ip ON ip.id = ar.placement_id
       ${PLACEMENT_LINKS}
       WHERE ar.id = $1::uuid
         AND COALESCE(i.company_id, rec.company_id) IN (
           SELECT company_id FROM uni_coordinators WHERE user_id = $2 AND company_id IS NOT NULL
           UNION
           SELECT company_id FROM company_users WHERE user_id = $2
         )`,
      [recordId, user.id]
    );
    const current = currentRows[0];
    if (!current) {
      throw new AppError(404, "NOT_FOUND", "Attendance record not found");
    }

    const previousStatus = String(current.status || "").toUpperCase();
    const previousNotes = current.notes == null ? null : String(current.notes);
    const currentDate = current.attendance_date ? String(current.attendance_date).slice(0, 10) : null;
    const nextDate = requestedDate || currentDate;
    const notesChanged = (notes || "") !== (previousNotes || "");
    const statusChanged = status !== previousStatus;
    const dateChanged = Boolean(nextDate && currentDate && nextDate !== currentDate);

    if (!statusChanged && !notesChanged && !dateChanged) {
      return current;
    }

    if (dateChanged) {
      const { rows: duplicateRows } = await client.query(
        `SELECT id FROM internship_attendance_records
         WHERE placement_id = $1::uuid AND attendance_date = $2::date AND id <> $3::uuid
         LIMIT 1`,
        [current.placement_id, nextDate, recordId]
      );
      if (duplicateRows[0]) {
        throw new AppError(
          409,
          "ATTENDANCE_ALREADY_RECORDED",
          "Attendance is already recorded for this student on the selected date."
        );
      }
    }

    if (statusChanged || notesChanged) {
      await client.query(
        `INSERT INTO internship_attendance_record_revisions
            (attendance_record_id, previous_status, previous_notes, revised_by_user_id)
         VALUES ($1, $2, $3, $4)`,
        [recordId, previousStatus, previousNotes, user.id]
      );
    }

    const { rows } = await client.query(
      `UPDATE internship_attendance_records
       SET status = $2, notes = $3, attendance_date = $4::date, updated_at = now()
       WHERE id = $1
       RETURNING id, placement_id, attendance_date, status, notes, created_at, updated_at`,
      [recordId, status, notes, nextDate]
    );
    const updated = rows[0];
    if (statusChanged) {
      await notifyAttendanceRecorded(updated.placement_id, status);
    }
    return {
      ...updated,
      previous_status: statusChanged || notesChanged ? previousStatus : null,
      previous_notes: statusChanged || notesChanged ? previousNotes : null,
    };
  });
}

/**
 * @param {string} userId
 */
export async function getPlacementsForUniCoordinator(userId) {
  const { rows } = await query(
    `SELECT ip.id, ip.status, ip.start_date, ip.end_date, ip.progress_notes,
            ip.completed_at, ip.uni_mark, ip.uni_mark_notes, ip.uni_marked_at,
            ip.created_at,
            ip.ritaj_proof_document_id, ip.ritaj_proof_submitted_at,
            rd.file_name AS ritaj_proof_file_name, rd.mime_type AS ritaj_proof_mime_type,
            ip.progress_report_1_submitted_at,
            ip.progress_report_2_submitted_at,
            ip.progress_report_3_submitted_at,
            COALESCE(i.title, 'Coordinator placement') AS internship_title,
            COALESCE(i.company_id, rec.company_id) AS company_id,
            c.name AS company_name,
            s.id AS student_id,
            u.display_name AS student_name, u.email AS student_email,
            s.program AS student_program, s.image AS student_image
     FROM internship_placements ip
     ${PLACEMENT_LINKS}
     JOIN users u ON u.id = s.user_id
     LEFT JOIN internship_documents rd ON rd.id = ip.ritaj_proof_document_id
     WHERE s.university_id IN (
       SELECT university_id FROM uni_coordinators WHERE user_id = $1
     )
     ORDER BY ip.created_at DESC`,
    [userId]
  );
  return rows;
}

/**
 * @param {string} placementId
 * @param {string} studentId
 * @param {{ id: string, role: string }} user
 * @param {{ originalname?: string, mimetype?: string, size?: number, buffer?: Buffer }|undefined} file
 */
export async function submitRitajProof(placementId, studentId, user, file) {
  const ctx = await assertPlacementAccess(placementId, user);
  if (ctx.student_id !== studentId) {
    throw new AppError(403, "FORBIDDEN", "This placement is not yours");
  }
  return withTransaction(async (client) => {
    const doc = await createRitajProofDocument(client, {
      placementId,
      userId: user.id,
      userRole: user.role,
      file,
    });
    const { rows } = await client.query(
      `UPDATE internship_placements
       SET ritaj_proof_document_id = $1,
           ritaj_proof_submitted_at = now()
       WHERE id = $2 AND status = 'active'
       RETURNING id, ritaj_proof_document_id, ritaj_proof_submitted_at`,
      [doc.id, placementId]
    );
    if (rows.length === 0) {
      throw new AppError(400, "INVALID_STATE", "Ritaj proof can only be uploaded for active internships");
    }
    return {
      placement_id: rows[0].id,
      ritaj_proof_document_id: rows[0].ritaj_proof_document_id,
      ritaj_proof_submitted_at: rows[0].ritaj_proof_submitted_at,
      ritaj_proof_file_name: doc.file_name,
      ritaj_proof_mime_type: doc.mime_type,
    };
  });
}

const PROGRESS_REPORT_COLUMNS = {
  1: "progress_report_1_submitted_at",
  2: "progress_report_2_submitted_at",
  3: "progress_report_3_submitted_at",
};

/**
 * @param {1|2|3} reportNumber
 */
function progressReportColumn(reportNumber) {
  const column = PROGRESS_REPORT_COLUMNS[reportNumber];
  if (!column) {
    throw new AppError(400, "VALIDATION_ERROR", "reportNumber must be 1, 2, or 3");
  }
  return column;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string, universityId?: string }} user
 * @param {1|2|3} reportNumber
 * @param {boolean} submitted
 */
export async function setPlacementProgressReport(placementId, user, reportNumber, submitted) {
  if (user.role !== USER_ROLES.UNIVERSITY_COORDINATOR) {
    throw new AppError(403, "FORBIDDEN", "University coordinator only");
  }
  await assertPlacementAccess(placementId, user);
  const column = progressReportColumn(reportNumber);
  const { rows } = await query(
    `UPDATE internship_placements
     SET ${column} = $1
     WHERE id = $2::uuid AND status = 'active'
     RETURNING id, progress_report_1_submitted_at, progress_report_2_submitted_at, progress_report_3_submitted_at`,
    [submitted ? new Date() : null, placementId]
  );
  if (rows.length === 0) {
    throw new AppError(400, "INVALID_STATE", "Progress reports can only be updated for active internships");
  }
  return rows[0];
}

/**
 * @param {string} userId
 * @param {1|2|3} reportNumber
 * @param {boolean} submitted
 */
export async function setProgressReportForAllActivePlacements(userId, reportNumber, submitted) {
  const column = progressReportColumn(reportNumber);
  const { rowCount } = await query(
    `UPDATE internship_placements
     SET ${column} = $1
     WHERE status = 'active'
       AND id IN (
         SELECT ip.id
         FROM internship_placements ip
         LEFT JOIN applications a ON a.id = ip.application_id
         LEFT JOIN coordinator_company_recommendations rec ON rec.id = ip.recommendation_id
         JOIN students s ON s.id = COALESCE(a.student_id, rec.student_id)
         WHERE s.university_id IN (
           SELECT university_id FROM uni_coordinators WHERE user_id = $2
         )
       )`,
    [submitted ? new Date() : null, userId]
  );
  return { updated: rowCount ?? 0 };
}

/**
 * @param {string} userId
 */
export async function getAssignmentOverviewForUniCoordinator(userId) {
  const { rows } = await query(
    `SELECT ia.id AS assignment_id,
            ia.title AS assignment_title,
            ia.details AS assignment_details,
            ia.due_date,
            ia.created_at AS assignment_created_at,
            ia.submissions_closed_at,
            ip.id AS placement_id,
            u.display_name AS student_name,
            s.id AS student_id,
            COALESCE(i.title, 'Coordinator placement') AS internship_title,
            c.name AS company_name,
            ad.id AS attachment_id,
            ad.file_name AS attachment_name,
            ad.mime_type AS attachment_mime_type,
            sub.id AS submission_id,
            sub.notes AS submission_notes,
            sub.submitted_at,
            sd.id AS submission_attachment_id,
            sd.file_name AS submission_attachment_name,
            sd.mime_type AS submission_attachment_mime_type,
            sd.file_size_bytes AS submission_attachment_size
     FROM internship_assignments ia
     JOIN internship_placements ip ON ip.id = ia.placement_id
     ${PLACEMENT_LINKS}
     JOIN users u ON u.id = s.user_id
     LEFT JOIN internship_assignment_submissions sub
       ON sub.assignment_id = ia.id AND sub.student_id = s.id
     LEFT JOIN internship_documents sd ON sd.id = sub.document_id
     LEFT JOIN internship_documents ad ON ad.id = ia.document_id
     WHERE s.university_id IN (
       SELECT university_id FROM uni_coordinators WHERE user_id = $1
     )
     ORDER BY ia.created_at DESC, ia.title, u.display_name`,
    [userId]
  );
  return rows;
}

/**
 * Assignment overview for company internship coordinators (their company's placements).
 * Uses PLACEMENT_LINKS once — companies table alias is `c` from that fragment.
 * @param {string} userId
 */
export async function getAssignmentOverviewForCompanyCoordinator(userId) {
  const { rows } = await query(
    `SELECT ia.id AS assignment_id,
            ia.title AS assignment_title,
            ia.details AS assignment_details,
            ia.due_date,
            ia.created_at AS assignment_created_at,
            ia.submissions_closed_at,
            ip.id AS placement_id,
            u.display_name AS student_name,
            s.id AS student_id,
            COALESCE(i.title, 'Coordinator placement') AS internship_title,
            c.name AS company_name,
            ad.id AS attachment_id,
            ad.file_name AS attachment_name,
            ad.mime_type AS attachment_mime_type,
            sub.id AS submission_id,
            sub.notes AS submission_notes,
            sub.submitted_at,
            sd.id AS submission_attachment_id,
            sd.file_name AS submission_attachment_name,
            sd.mime_type AS submission_attachment_mime_type,
            sd.file_size_bytes AS submission_attachment_size,
            ROW_NUMBER() OVER (PARTITION BY ip.id ORDER BY ia.created_at ASC)::int AS assignment_number,
            COUNT(*) OVER (PARTITION BY ip.id)::int AS placement_assignment_count
     FROM internship_assignments ia
     JOIN internship_placements ip ON ip.id = ia.placement_id
     ${PLACEMENT_LINKS}
     JOIN users u ON u.id = s.user_id
     LEFT JOIN internship_assignment_submissions sub
       ON sub.assignment_id = ia.id AND sub.student_id = s.id
     LEFT JOIN internship_documents sd ON sd.id = sub.document_id
     LEFT JOIN internship_documents ad ON ad.id = ia.document_id
     WHERE COALESCE(i.company_id, rec.company_id) IN (
       SELECT company_id FROM uni_coordinators WHERE user_id = $1 AND company_id IS NOT NULL
       UNION
       SELECT company_id FROM company_users WHERE user_id = $1
     )
     ORDER BY ia.created_at DESC, u.display_name`,
    [userId]
  );
  return rows;
}

/**
 * @param {string[]} assignmentIds
 * @param {{ id: string, role: string, universityId?: string }} user
 */
export async function closeAssignmentSubmissions(assignmentIds, user) {
  if (!Array.isArray(assignmentIds) || assignmentIds.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "assignmentIds required");
  }
  const uniqueIds = [...new Set(assignmentIds.map((id) => String(id)))];
  for (const assignmentId of uniqueIds) {
    const assignment = await getAssignmentById(assignmentId);
    if (!assignment) {
      throw new AppError(404, "NOT_FOUND", "Assignment not found");
    }
    await assertPlacementAccess(assignment.placement_id, user);
  }
  const { rowCount } = await query(
    `UPDATE internship_assignments
     SET submissions_closed_at = COALESCE(submissions_closed_at, now())
     WHERE id = ANY($1::uuid[])`,
    [uniqueIds]
  );
  await notifyAssignmentSubmissionsClosed(uniqueIds);
  return { updated: rowCount ?? 0 };
}

/**
 * @param {string[]} assignmentIds
 * @param {{ id: string, role: string, universityId?: string, companyId?: string }} user
 */
export async function deleteAssignments(assignmentIds, user) {
  if (!Array.isArray(assignmentIds) || assignmentIds.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "assignmentIds required");
  }
  const uniqueIds = [...new Set(assignmentIds.map((id) => String(id)))];
  for (const assignmentId of uniqueIds) {
    const assignment = await getAssignmentById(assignmentId);
    if (!assignment) {
      throw new AppError(404, "NOT_FOUND", "Assignment not found");
    }
    await assertPlacementAccess(assignment.placement_id, user);
  }
  const { rowCount } = await query(`DELETE FROM internship_assignments WHERE id = ANY($1::uuid[])`, [
    uniqueIds,
  ]);
  return { deleted: rowCount ?? 0 };
}

/**
 * @param {string[]} assignmentIds
 * @param {{ id: string, role: string, universityId?: string, companyId?: string }} user
 * @param {{ title?: string, details?: string|null, dueDate?: string|null }} body
 */
export async function updateAssignments(assignmentIds, user, body) {
  if (!Array.isArray(assignmentIds) || assignmentIds.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "assignmentIds required");
  }
  const title = String(body.title || "").trim();
  if (!title) {
    throw new AppError(400, "VALIDATION_ERROR", "title is required");
  }
  const details = body.details == null ? null : String(body.details).trim().slice(0, 8000);
  const dueDate = body.dueDate ? String(body.dueDate).slice(0, 10) : null;
  const uniqueIds = [...new Set(assignmentIds.map((id) => String(id)))];
  for (const assignmentId of uniqueIds) {
    const assignment = await getAssignmentById(assignmentId);
    if (!assignment) {
      throw new AppError(404, "NOT_FOUND", "Assignment not found");
    }
    await assertPlacementAccess(assignment.placement_id, user);
  }
  const { rowCount } = await query(
    `UPDATE internship_assignments
     SET title = $1,
         details = $2,
         due_date = $3::date
     WHERE id = ANY($4::uuid[])`,
    [title.slice(0, 500), details, dueDate, uniqueIds]
  );
  return { updated: rowCount ?? 0 };
}

/**
 * @param {string} companyId
 * @param {{ email: string, password: string, displayName?: string }} params
 */
export async function createCompanyCoordinator(companyId, { email, password, displayName }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  if (!normalizedEmail || !password) throw new AppError(400, "VALIDATION_ERROR", "email and password required");

  const passwordHash = await hashPassword(password);

  const created = await withTransaction(async (client) => {
    const existing = await client.query("SELECT id FROM users WHERE email = $1", [normalizedEmail]);
    if (existing.rows.length > 0) throw new AppError(409, "EMAIL_EXISTS", "Email already registered");

    const u = await client.query(
      `INSERT INTO users (email, password_hash, display_name, role, approval_status, approved_at)
       VALUES ($1, $2, $3, $4, 'APPROVED', now())
       RETURNING id, email, display_name, role, approval_status, created_at`,
      [normalizedEmail, passwordHash, displayName || null, USER_ROLES.INTERNSHIP_COORDINATOR]
    );
    const userId = u.rows[0].id;

    const uniRow = await client.query(
      `SELECT DISTINCT university_id FROM internships WHERE company_id = $1 AND university_id IS NOT NULL LIMIT 1`,
      [companyId]
    );
    let finalUniId = uniRow.rows[0]?.university_id || null;

    if (!finalUniId) {
      const anyUni = await client.query("SELECT id FROM universities ORDER BY created_at ASC LIMIT 1");
      finalUniId = anyUni.rows[0]?.id || null;
    }

    if (!finalUniId) {
      throw new AppError(
        400,
        "NO_UNIVERSITY",
        "Cannot create a coordinator until at least one university exists in the system."
      );
    }

    await client.query(
      `INSERT INTO uni_coordinators (user_id, university_id, company_id, department)
       VALUES ($1, $2, $3, $4)`,
      [userId, finalUniId, companyId, "Company Coordinator"]
    );

    return u.rows[0];
  });

  const companyRow = await query("SELECT name FROM companies WHERE id = $1", [companyId]);
  await notifyInternCoordinatorCreated(created.id, companyRow.rows[0]?.name || "your company");
  return created;
}

/**
 * @param {string} companyId
 */
export async function listCompanyCoordinators(companyId) {
  const { rows } = await query(
    `SELECT u.id, u.email, u.display_name, u.approval_status, u.created_at
     FROM users u
     INNER JOIN uni_coordinators uc ON uc.user_id = u.id
     WHERE uc.company_id = $1::uuid
       AND u.role = $2
     ORDER BY u.created_at ASC`,
    [companyId, USER_ROLES.INTERNSHIP_COORDINATOR]
  );
  return rows;
}

/**
 * @param {string} studentId
 */
export async function hasActivePlacement(studentId) {
  const { rows } = await query(
    `SELECT ip.id FROM internship_placements ip
     ${PLACEMENT_LINKS}
     WHERE s.id = $1::uuid AND ip.status = 'active'
     LIMIT 1`,
    [studentId]
  );
  return rows.length > 0;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string, companyId?: string, universityId?: string }} user
 */
export async function completePlacement(placementId, user) {
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  await assertPlacementAccess(placementId, user);
  const { rows } = await query(
    `UPDATE internship_placements
     SET status = 'completed',
         end_date = COALESCE(end_date, CURRENT_DATE),
         completed_at = COALESCE(completed_at, now()),
         completed_by_user_id = COALESCE(completed_by_user_id, $2::uuid)
     WHERE id = $1 AND status = 'active'
     RETURNING id, status, start_date, end_date, completed_at`,
    [placementId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(400, "INVALID_STATE", "Only active internships can be completed");
  }
  const completed = rows[0];
  await notifyPlacementCompleted(placementId);
  return completed;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string, universityId?: string }} user
 * @param {{ mark: number, notes?: string|null }} body
 */
export async function setPlacementUniMark(placementId, user, { mark, notes }) {
  if (user.role !== USER_ROLES.UNIVERSITY_COORDINATOR) {
    throw new AppError(403, "FORBIDDEN", "University coordinator only");
  }
  await assertPlacementAccess(placementId, user);
  const markNum = Number(mark);
  if (Number.isNaN(markNum) || markNum < 0 || markNum > 100) {
    throw new AppError(400, "VALIDATION_ERROR", "mark must be between 0 and 100");
  }
  const markNotes =
    notes == null || String(notes).trim() === "" ? null : String(notes).trim().slice(0, 2000);
  const { rows } = await query(
    `UPDATE internship_placements
     SET uni_mark = $1,
         uni_mark_notes = $2,
         uni_marked_at = now(),
         uni_marked_by_user_id = $3
     WHERE id = $4 AND status = 'completed'
     RETURNING id, status, start_date, end_date, completed_at, uni_mark, uni_mark_notes, uni_marked_at`,
    [markNum, markNotes, user.id, placementId]
  );
  if (rows.length === 0) {
    throw new AppError(400, "INVALID_STATE", "Only completed internships can be marked");
  }
  const marked = rows[0];
  await notifyPlacementMarkSet(placementId, markNum);
  return marked;
}

/**
 * @param {string} studentId
 */
export async function getStudentInternshipHistory(studentId) {
  const { rows } = await query(
    `SELECT ip.id, ip.status, ip.start_date, ip.end_date, ip.completed_at,
            COALESCE(i.title, 'Internship at ' || c.name) AS internship_title,
            c.name AS company_name, c.image AS company_image
     FROM internship_placements ip
     ${PLACEMENT_LINKS}
     WHERE s.id = $1::uuid
       AND ip.status = 'completed'
       AND ip.uni_mark IS NOT NULL
       AND ip.uni_mark >= 60
     ORDER BY COALESCE(ip.completed_at, ip.end_date, ip.updated_at) DESC NULLS LAST`,
    [studentId]
  );
  return rows;
}

/**
 * @param {string} placementId
 * @param {{ id: string, role: string, companyId?: string, universityId?: string }} user
 * @param {string|null|undefined} progressNotes
 */
export async function updatePlacementProgressNotes(placementId, user, progressNotes) {
  if (![USER_ROLES.COMPANY, USER_ROLES.INTERNSHIP_COORDINATOR].includes(user.role)) {
    throw new AppError(403, "FORBIDDEN", "Company coordinators only");
  }
  await assertPlacementAccess(placementId, user);
  const notes =
    progressNotes == null || String(progressNotes).trim() === ""
      ? null
      : String(progressNotes).trim().slice(0, 8000);
  const { rows } = await query(
    `UPDATE internship_placements
     SET progress_notes = $1
     WHERE id = $2 AND status = 'active'
     RETURNING id, progress_notes, status, start_date, end_date`,
    [notes, placementId]
  );
  if (rows.length === 0) {
    const { rows: existing } = await query(`SELECT status FROM internship_placements WHERE id = $1`, [placementId]);
    if (existing.length === 0) {
      throw new AppError(404, "NOT_FOUND", "Placement not found");
    }
    throw new AppError(400, "INVALID_STATE", "Progress notes can only be updated for active internships");
  }
  const updated = rows[0];
  if (notes) {
    await notifyProgressNotesUpdated(placementId);
  }
  return updated;
}
