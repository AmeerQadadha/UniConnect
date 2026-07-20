import { query } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import { getUserContextByUserId } from "./userContextService.js";
import { notifyInternalMailReceived } from "./notificationEvents.js";

const ROLE_LABELS = {
  [USER_ROLES.STUDENT]: "Student",
  [USER_ROLES.COMPANY]: "Company",
  [USER_ROLES.UNIVERSITY_COORDINATOR]: "University Coordinator",
  [USER_ROLES.INTERNSHIP_COORDINATOR]: "Internship Coordinator",
  [USER_ROLES.ADMIN]: "Admin",
};

/**
 * @param {import('pg').QueryResultRow} row
 */
function mapRecipientRow(row) {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    roleLabel: ROLE_LABELS[row.role] || row.role,
    universityName: row.university_name ?? null,
    companyName: row.company_name ?? null,
  };
}

/**
 * @param {import('pg').QueryResultRow} row
 * @param {string} viewerUserId
 */
function mapMessageRow(row, viewerUserId) {
  const isRecipient = row.recipient_user_id === viewerUserId;
  return {
    id: row.id,
    subject: row.subject,
    body: row.body,
    createdAt: row.created_at,
    readAt: row.read_at,
    isRead: Boolean(row.read_at),
    starred: isRecipient ? row.recipient_starred : row.sender_starred,
    folder: isRecipient ? "inbox" : "sent",
    sender: {
      id: row.sender_user_id,
      displayName: row.sender_display_name,
      email: row.sender_email,
      role: row.sender_role,
    },
    recipient: {
      id: row.recipient_user_id,
      displayName: row.recipient_display_name,
      email: row.recipient_email,
      role: row.recipient_role,
    },
    peer: isRecipient
      ? {
          id: row.sender_user_id,
          displayName: row.sender_display_name,
          email: row.sender_email,
          role: row.sender_role,
        }
      : {
          id: row.recipient_user_id,
          displayName: row.recipient_display_name,
          email: row.recipient_email,
          role: row.recipient_role,
        },
  };
}

/**
 * @param {string} studentId
 */
async function getStudentTrainingCompanyIds(studentId) {
  const { rows } = await query(
    `SELECT DISTINCT i.company_id
       FROM internship_placements ip
       JOIN applications a ON a.id = ip.application_id
       JOIN internships i ON i.id = a.internship_id
      WHERE a.student_id = $1
        AND ip.status = 'active'`,
    [studentId]
  );
  return rows.map((r) => r.company_id);
}

/**
 * @param {object} user
 */
async function listAllowedRecipients(user) {
  if (user.role === USER_ROLES.ADMIN) {
    const { rows } = await query(
      `SELECT u.id, u.email, u.display_name, u.role,
              uni.name AS university_name,
              comp.name AS company_name
         FROM users u
         LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
         LEFT JOIN universities uni ON uni.id = uc.university_id
         LEFT JOIN company_users cu ON cu.user_id = u.id
         LEFT JOIN companies comp ON comp.id = cu.company_id
        WHERE u.id <> $1
        ORDER BY u.role, u.display_name NULLS LAST, u.email`,
      [user.id]
    );
    return rows.map(mapRecipientRow);
  }

  if (user.role === USER_ROLES.STUDENT && user.studentId) {
    const { rows: studentRow } = await query(
      "SELECT university_id FROM students WHERE id = $1",
      [user.studentId]
    );
    const universityId = studentRow[0]?.university_id;
    const companyIds = await getStudentTrainingCompanyIds(user.studentId);
    const companyClause =
      companyIds.length > 0
        ? `OR (u.role = 'COMPANY' AND cu.company_id = ANY($3::uuid[]))
           OR (u.role = 'INTERNSHIP_COORDINATOR' AND uc.company_id = ANY($3::uuid[]))`
        : "";

    const { rows } = await query(
      `SELECT DISTINCT u.id, u.email, u.display_name, u.role,
              uni.name AS university_name,
              comp.name AS company_name
         FROM users u
         LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
         LEFT JOIN universities uni ON uni.id = uc.university_id
         LEFT JOIN company_users cu ON cu.user_id = u.id
         LEFT JOIN companies comp ON comp.id = cu.company_id
        WHERE u.id <> $1
          AND (
            u.role = 'ADMIN'
            OR (u.role = 'UNIVERSITY_COORDINATOR' AND uc.university_id = $2)
            ${companyClause}
          )
        ORDER BY u.display_name NULLS LAST, u.email`,
      companyIds.length > 0 ? [user.id, universityId, companyIds] : [user.id, universityId]
    );
    return rows.map(mapRecipientRow);
  }

  if (user.role === USER_ROLES.UNIVERSITY_COORDINATOR && user.universityId) {
    const { rows } = await query(
      `SELECT DISTINCT u.id, u.email, u.display_name, u.role,
              uni.name AS university_name,
              comp.name AS company_name
         FROM users u
         LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
         LEFT JOIN universities uni ON uni.id = uc.university_id
         LEFT JOIN company_users cu ON cu.user_id = u.id
         LEFT JOIN companies comp ON comp.id = cu.company_id
         LEFT JOIN students s ON s.user_id = u.id
        WHERE u.id <> $1
          AND (
            u.role = 'ADMIN'
            OR u.role = 'COMPANY'
            OR (u.role = 'STUDENT' AND s.university_id = $2)
            OR (u.role = 'INTERNSHIP_COORDINATOR' AND uc.university_id = $2)
          )
        ORDER BY u.role, u.display_name NULLS LAST, u.email`,
      [user.id, user.universityId]
    );
    return rows.map(mapRecipientRow);
  }

  if (user.role === USER_ROLES.COMPANY && user.companyId) {
    const { rows } = await query(
      `SELECT DISTINCT u.id, u.email, u.display_name, u.role,
              uni.name AS university_name,
              comp.name AS company_name
         FROM users u
         LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
         LEFT JOIN universities uni ON uni.id = uc.university_id
         LEFT JOIN company_users cu ON cu.user_id = u.id
         LEFT JOIN companies comp ON comp.id = cu.company_id
         LEFT JOIN students s ON s.user_id = u.id
        WHERE u.id <> $1
          AND (
            u.role = 'ADMIN'
            OR u.role = 'UNIVERSITY_COORDINATOR'
            OR (u.role = 'INTERNSHIP_COORDINATOR' AND uc.company_id = $2)
            OR (
              u.role = 'STUDENT'
              AND (
                s.id IN (
                  SELECT a.student_id
                    FROM applications a
                    JOIN internships i ON i.id = a.internship_id
                   WHERE i.company_id = $2
                )
                OR s.id IN (
                  SELECT r.student_id
                    FROM coordinator_company_recommendations r
                   WHERE r.company_id = $2
                )
                OR s.id IN (
                  SELECT a.student_id
                    FROM internship_placements ip
                    JOIN applications a ON a.id = ip.application_id
                    JOIN internships i ON i.id = a.internship_id
                   WHERE i.company_id = $2
                     AND ip.status = 'active'
                )
              )
            )
          )
        ORDER BY u.display_name NULLS LAST, u.email`,
      [user.id, user.companyId]
    );
    return rows.map(mapRecipientRow);
  }

  if (user.role === USER_ROLES.INTERNSHIP_COORDINATOR && user.companyId) {
    const { rows } = await query(
      `SELECT DISTINCT u.id, u.email, u.display_name, u.role,
              uni.name AS university_name,
              comp.name AS company_name
         FROM users u
         LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
         LEFT JOIN universities uni ON uni.id = uc.university_id
         LEFT JOIN company_users cu ON cu.user_id = u.id
         LEFT JOIN companies comp ON comp.id = cu.company_id
         LEFT JOIN students s ON s.user_id = u.id
        WHERE u.id <> $1
          AND (
            u.role = 'ADMIN'
            OR (u.role = 'UNIVERSITY_COORDINATOR' AND uc.university_id = $2)
            OR (
              u.role = 'STUDENT'
              AND s.id IN (
                SELECT a.student_id
                  FROM internship_placements ip
                  JOIN applications a ON a.id = ip.application_id
                  JOIN internships i ON i.id = a.internship_id
                 WHERE i.company_id = $3
                   AND ip.status = 'active'
              )
            )
          )
        ORDER BY u.display_name NULLS LAST, u.email`,
      [user.id, user.universityId, user.companyId]
    );
    return rows.map(mapRecipientRow);
  }

  return [];
}

/**
 * @param {object} sender
 * @param {string} recipientUserId
 */
export async function assertCanSendTo(sender, recipientUserId) {
  if (sender.id === recipientUserId) {
    throw new AppError(400, "INVALID_RECIPIENT", "You cannot send mail to yourself.");
  }
  const allowed = await listAllowedRecipients(sender);
  if (!allowed.some((r) => r.id === recipientUserId)) {
    throw new AppError(403, "FORBIDDEN_RECIPIENT", "You are not allowed to send mail to this user.");
  }
}

/**
 * @param {object} user
 */
export async function listRecipients(user) {
  return listAllowedRecipients(user);
}

/**
 * @param {object} sender
 * @param {{ recipientUserId: string, subject: string, body: string }} payload
 */
export async function sendMessage(sender, payload) {
  const subject = String(payload.subject ?? "").trim();
  const body = String(payload.body ?? "").trim();
  if (!subject) {
    throw new AppError(400, "VALIDATION_ERROR", "Subject is required.");
  }
  if (!body) {
    throw new AppError(400, "VALIDATION_ERROR", "Message body is required.");
  }

  const recipient = await getUserContextByUserId(payload.recipientUserId);
  if (!recipient) {
    throw new AppError(404, "RECIPIENT_NOT_FOUND", "Recipient not found.");
  }

  await assertCanSendTo(sender, payload.recipientUserId);

  const { rows } = await query(
    `INSERT INTO internal_messages (sender_user_id, recipient_user_id, subject, body)
     VALUES ($1, $2, $3, $4)
     RETURNING id, created_at`,
    [sender.id, payload.recipientUserId, subject, body]
  );
  const messageId = rows[0].id;
  const senderRow = await query("SELECT display_name, email FROM users WHERE id = $1", [sender.id]);
  const senderName = senderRow.rows[0]?.display_name || senderRow.rows[0]?.email || "Someone";
  await notifyInternalMailReceived(payload.recipientUserId, senderName, subject, messageId);
  return { id: messageId, createdAt: rows[0].created_at };
}

/**
 * @param {object} user
 * @param {'inbox'|'sent'|'starred'|'trash'} folder
 */
export async function listMessages(user, folder = "inbox") {
  let sql;
  const params = [user.id];

  if (folder === "inbox") {
    sql = `
      SELECT m.*,
             su.display_name AS sender_display_name, su.email AS sender_email, su.role AS sender_role,
             ru.display_name AS recipient_display_name, ru.email AS recipient_email, ru.role AS recipient_role
        FROM internal_messages m
        JOIN users su ON su.id = m.sender_user_id
        JOIN users ru ON ru.id = m.recipient_user_id
       WHERE m.recipient_user_id = $1
         AND m.recipient_deleted_at IS NULL
       ORDER BY m.created_at DESC`;
  } else if (folder === "sent") {
    sql = `
      SELECT m.*,
             su.display_name AS sender_display_name, su.email AS sender_email, su.role AS sender_role,
             ru.display_name AS recipient_display_name, ru.email AS recipient_email, ru.role AS recipient_role
        FROM internal_messages m
        JOIN users su ON su.id = m.sender_user_id
        JOIN users ru ON ru.id = m.recipient_user_id
       WHERE m.sender_user_id = $1
         AND m.sender_deleted_at IS NULL
       ORDER BY m.created_at DESC`;
  } else if (folder === "starred") {
    sql = `
      SELECT m.*,
             su.display_name AS sender_display_name, su.email AS sender_email, su.role AS sender_role,
             ru.display_name AS recipient_display_name, ru.email AS recipient_email, ru.role AS recipient_role
        FROM internal_messages m
        JOIN users su ON su.id = m.sender_user_id
        JOIN users ru ON ru.id = m.recipient_user_id
       WHERE (
         (m.recipient_user_id = $1 AND m.recipient_starred = TRUE AND m.recipient_deleted_at IS NULL)
         OR (m.sender_user_id = $1 AND m.sender_starred = TRUE AND m.sender_deleted_at IS NULL)
       )
       ORDER BY m.created_at DESC`;
  } else if (folder === "trash") {
    sql = `
      SELECT m.*,
             su.display_name AS sender_display_name, su.email AS sender_email, su.role AS sender_role,
             ru.display_name AS recipient_display_name, ru.email AS recipient_email, ru.role AS recipient_role
        FROM internal_messages m
        JOIN users su ON su.id = m.sender_user_id
        JOIN users ru ON ru.id = m.recipient_user_id
       WHERE (
         (m.recipient_user_id = $1 AND m.recipient_deleted_at IS NOT NULL)
         OR (m.sender_user_id = $1 AND m.sender_deleted_at IS NOT NULL)
       )
       ORDER BY m.created_at DESC`;
  } else {
    throw new AppError(400, "INVALID_FOLDER", "Unknown mail folder.");
  }

  const { rows } = await query(sql, params);
  return rows.map((row) => mapMessageRow(row, user.id));
}

/**
 * @param {object} user
 * @param {string} messageId
 */
export async function getMessage(user, messageId) {
  const { rows } = await query(
    `SELECT m.*,
            su.display_name AS sender_display_name, su.email AS sender_email, su.role AS sender_role,
            ru.display_name AS recipient_display_name, ru.email AS recipient_email, ru.role AS recipient_role
       FROM internal_messages m
       JOIN users su ON su.id = m.sender_user_id
       JOIN users ru ON ru.id = m.recipient_user_id
      WHERE m.id = $1
        AND (m.sender_user_id = $2 OR m.recipient_user_id = $2)`,
    [messageId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "MESSAGE_NOT_FOUND", "Message not found.");
  }
  return mapMessageRow(rows[0], user.id);
}

/**
 * @param {object} user
 * @param {string} messageId
 */
export async function markMessageRead(user, messageId) {
  const { rows } = await query(
    `UPDATE internal_messages
        SET read_at = COALESCE(read_at, now())
      WHERE id = $1
        AND recipient_user_id = $2
      RETURNING id`,
    [messageId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "MESSAGE_NOT_FOUND", "Message not found.");
  }
  return { ok: true };
}

/**
 * @param {object} user
 * @param {string} messageId
 */
export async function toggleMessageStar(user, messageId) {
  const { rows } = await query(
    `SELECT id, sender_user_id, recipient_user_id, sender_starred, recipient_starred
       FROM internal_messages
      WHERE id = $1
        AND (sender_user_id = $2 OR recipient_user_id = $2)`,
    [messageId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "MESSAGE_NOT_FOUND", "Message not found.");
  }
  const row = rows[0];
  if (row.recipient_user_id === user.id) {
    await query(
      `UPDATE internal_messages SET recipient_starred = NOT recipient_starred WHERE id = $1`,
      [messageId]
    );
    return { starred: !row.recipient_starred };
  }
  await query(`UPDATE internal_messages SET sender_starred = NOT sender_starred WHERE id = $1`, [messageId]);
  return { starred: !row.sender_starred };
}

/**
 * @param {object} user
 * @param {string} messageId
 */
export async function trashMessage(user, messageId) {
  const { rows } = await query(
    `SELECT id, sender_user_id, recipient_user_id
       FROM internal_messages
      WHERE id = $1
        AND (sender_user_id = $2 OR recipient_user_id = $2)`,
    [messageId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "MESSAGE_NOT_FOUND", "Message not found.");
  }
  const row = rows[0];
  if (row.recipient_user_id === user.id) {
    await query(
      `UPDATE internal_messages SET recipient_deleted_at = COALESCE(recipient_deleted_at, now()) WHERE id = $1`,
      [messageId]
    );
  }
  if (row.sender_user_id === user.id) {
    await query(
      `UPDATE internal_messages SET sender_deleted_at = COALESCE(sender_deleted_at, now()) WHERE id = $1`,
      [messageId]
    );
  }
  return { ok: true };
}

/**
 * @param {object} user
 * @param {string} messageId
 */
export async function restoreMessage(user, messageId) {
  const { rows } = await query(
    `SELECT id, sender_user_id, recipient_user_id
       FROM internal_messages
      WHERE id = $1
        AND (sender_user_id = $2 OR recipient_user_id = $2)`,
    [messageId, user.id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "MESSAGE_NOT_FOUND", "Message not found.");
  }
  const row = rows[0];
  if (row.recipient_user_id === user.id) {
    await query(`UPDATE internal_messages SET recipient_deleted_at = NULL WHERE id = $1`, [messageId]);
  }
  if (row.sender_user_id === user.id) {
    await query(`UPDATE internal_messages SET sender_deleted_at = NULL WHERE id = $1`, [messageId]);
  }
  return { ok: true };
}

/**
 * @param {object} user
 */
export async function getUnreadCount(user) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
       FROM internal_messages
      WHERE recipient_user_id = $1
        AND read_at IS NULL
        AND recipient_deleted_at IS NULL`,
    [user.id]
  );
  return rows[0]?.count ?? 0;
}
