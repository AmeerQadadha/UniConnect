import { query } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";
import {
  notifyAccountLocked,
  notifyAccountUnlocked,
  notifyCoordinatorApproved,
  notifyCoordinatorRejected,
} from "./notificationEvents.js";

export async function getDashboardStats() {
  const countsSql = `SELECT
      COUNT(*) FILTER (WHERE role = 'STUDENT')::int AS students_count,
      COUNT(*) FILTER (WHERE role = 'COMPANY')::int AS companies_count,
      COUNT(*) FILTER (WHERE role = 'UNIVERSITY_COORDINATOR')::int AS university_coordinators_count,
      COUNT(*) FILTER (WHERE role = 'INTERNSHIP_COORDINATOR')::int AS internship_coordinators_count,
      COUNT(*) FILTER (WHERE role = 'ADMIN')::int AS admins_count,
      COUNT(*) FILTER (
        WHERE role IN ('UNIVERSITY_COORDINATOR', 'INTERNSHIP_COORDINATOR', 'COMPANY')
          AND approval_status = 'PENDING'
      )::int AS pending_requests_count,
      COUNT(*) FILTER (WHERE account_locked = TRUE)::int AS locked_accounts_count,
      COUNT(*)::int AS users_count
    FROM users`;
  const { rows: countsRows } = await query(countsSql);

  const activitySql = `SELECT
      (SELECT COUNT(*)::int FROM internship_placements WHERE status = 'active') AS active_interns_count,
      (SELECT COUNT(*)::int FROM internship_placements WHERE status = 'completed') AS completed_placements_count,
      (SELECT COUNT(*)::int FROM internships WHERE status = 'open') AS open_internships_count,
      (SELECT COUNT(*)::int FROM applications) AS applications_count`;
  const { rows: activityRows } = await query(activitySql);

  return {
    ...(countsRows[0] || {}),
    ...(activityRows[0] || {}),
  };
}

export async function listUsers() {
  const { rows } = await query(
    `SELECT u.id,
            u.email,
            u.display_name,
            u.role,
            u.approval_status,
            u.account_locked,
            u.account_lock_reason,
            u.created_at,
            u.approved_at,
            uc.university_id,
            uni.name AS university_name,
            cu.company_id,
            comp.name AS company_name
     FROM users u
     LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
     LEFT JOIN universities uni ON uni.id = uc.university_id
     LEFT JOIN company_users cu ON cu.user_id = u.id
     LEFT JOIN companies comp ON comp.id = cu.company_id
     ORDER BY u.created_at DESC`
  );
  return rows;
}

export async function listPendingCoordinatorRequests() {
  const { rows } = await query(
    `SELECT u.id,
            u.email,
            u.display_name,
            u.role,
            u.approval_status,
            u.created_at,
            uc.department,
            uc.university_id,
            uni.name AS university_name,
            uc.company_id,
            comp.name AS company_name
     FROM users u
     LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
     LEFT JOIN universities uni ON uni.id = uc.university_id
     LEFT JOIN companies comp ON comp.id = uc.company_id
     WHERE u.role IN ('UNIVERSITY_COORDINATOR', 'INTERNSHIP_COORDINATOR', 'COMPANY')
       AND u.approval_status = 'PENDING'
     ORDER BY u.created_at ASC`
  );
  return rows;
}

export async function lockUserAccount(userId, adminUserId, reason) {
  const note = String(reason ?? "").trim().slice(0, 2000) || null;
  const { rows } = await query(
    `UPDATE users
     SET account_locked = TRUE,
         account_locked_at = now(),
         account_locked_by_user_id = $2,
         account_lock_reason = $3,
         updated_at = now()
     WHERE id = $1
     RETURNING id, email, display_name, role, account_locked, account_lock_reason`,
    [userId, adminUserId, note]
  );
  if (rows.length === 0) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }
  const locked = rows[0];
  await notifyAccountLocked(locked.id, note);
  return locked;
}

export async function unlockUserAccount(userId) {
  const { rows } = await query(
    `UPDATE users
     SET account_locked = FALSE,
         account_locked_at = NULL,
         account_locked_by_user_id = NULL,
         account_lock_reason = NULL,
         updated_at = now()
     WHERE id = $1
     RETURNING id, email, display_name, role, account_locked`,
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }
  const unlocked = rows[0];
  await notifyAccountUnlocked(unlocked.id);
  return unlocked;
}

/**
 * @param {string} userId
 * @param {string} adminUserId
 */
export async function deleteUserAccount(userId, adminUserId) {
  if (userId === adminUserId) {
    throw new AppError(400, "INVALID_OPERATION", "You cannot delete your own account.");
  }

  const { rows: targetRows } = await query(
    `SELECT id, role, email, display_name
       FROM users
      WHERE id = $1`,
    [userId]
  );
  if (!targetRows.length) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }
  const target = targetRows[0];

  if (target.role === USER_ROLES.ADMIN) {
    const { rows: adminRows } = await query(
      `SELECT COUNT(*)::int AS count
         FROM users
        WHERE role = 'ADMIN'`
    );
    const adminCount = Number(adminRows[0]?.count ?? 0);
    if (adminCount <= 1) {
      throw new AppError(400, "LAST_ADMIN", "Cannot delete the last admin account.");
    }
  }

  const { rows } = await query(
    `DELETE FROM users
      WHERE id = $1
      RETURNING id, role, email, display_name`,
    [userId]
  );
  if (!rows.length) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }
  return rows[0];
}

/**
 * @param {string} requestUserId
 * @param {string} adminUserId
 */
export async function approveCoordinatorRequest(requestUserId, adminUserId) {
  const { rows } = await query(
    `UPDATE users
     SET approval_status = 'APPROVED',
         approved_at = now(),
         approved_by_user_id = $2,
         rejection_reason = NULL,
         updated_at = now()
     WHERE id = $1
       AND role IN ('UNIVERSITY_COORDINATOR', 'INTERNSHIP_COORDINATOR', 'COMPANY')
     RETURNING id, email, display_name, role, approval_status, approved_at`,
    [requestUserId, adminUserId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Coordinator request not found");
  }
  const approved = rows[0];
  await notifyCoordinatorApproved(approved.id);
  return approved;
}

/**
 * @param {string} requestUserId
 * @param {string} adminUserId
 * @param {string|null|undefined} reason
 */
export async function rejectCoordinatorRequest(requestUserId, adminUserId, reason) {
  const rejectionReason = String(reason ?? "").trim().slice(0, 2000) || null;
  const { rows } = await query(
    `UPDATE users
     SET approval_status = 'REJECTED',
         approved_at = NULL,
         approved_by_user_id = $2,
         rejection_reason = $3,
         updated_at = now()
     WHERE id = $1
       AND role IN ('UNIVERSITY_COORDINATOR', 'INTERNSHIP_COORDINATOR', 'COMPANY')
     RETURNING id, email, display_name, role, approval_status, rejection_reason`,
    [requestUserId, adminUserId, rejectionReason]
  );
  if (rows.length === 0) {
    throw new AppError(404, "REQUEST_NOT_FOUND", "Coordinator request not found");
  }
  const rejected = rows[0];
  await notifyCoordinatorRejected(rejected.id, rejectionReason);
  return rejected;
}

/**
 * @param {{ role: string }} user
 */
export function assertAdminRole(user) {
  if (!user || user.role !== USER_ROLES.ADMIN) {
    throw new AppError(403, "FORBIDDEN", "Admin access required");
  }
}
