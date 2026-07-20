import { query } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";

/**
 * Resolves the same user shape as req.user (for JWT in v2 or X-User-Id in v1).
 * @param {string} userId
 * @returns {Promise<{ id: string, role: string, studentId?: string, companyId?: string, universityId?: string } | null>}
 */
export async function getUserContextByUserId(userId) {
  const { rows } = await query(
    "SELECT id, role, approval_status, account_locked, account_lock_reason FROM users WHERE id = $1",
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }
  const {
    id,
    role,
    approval_status: approvalStatus,
    account_locked: accountLocked,
    account_lock_reason: accountLockReason,
  } = rows[0];
  const ctx = { id, role, approvalStatus, accountLocked, accountLockReason };
  if (role === USER_ROLES.STUDENT) {
    const s = await query("SELECT id FROM students WHERE user_id = $1", [id]);
    if (s.rows[0]) {
      ctx.studentId = s.rows[0].id;
    }
  } else if (role === USER_ROLES.COMPANY) {
    const c = await query(
      "SELECT company_id FROM company_users WHERE user_id = $1 ORDER BY created_at ASC LIMIT 1",
      [id]
    );
    if (c.rows[0]) {
      ctx.companyId = c.rows[0].company_id;
    }
  } else if (role === USER_ROLES.UNIVERSITY_COORDINATOR || role === USER_ROLES.INTERNSHIP_COORDINATOR) {
    const u = await query("SELECT university_id FROM uni_coordinators WHERE user_id = $1", [id]);
    if (u.rows[0]) {
      ctx.universityId = u.rows[0].university_id;
    }
    if (role === USER_ROLES.INTERNSHIP_COORDINATOR) {
      const comp = await query("SELECT company_id FROM uni_coordinators WHERE user_id = $1 AND company_id IS NOT NULL LIMIT 1", [id]);
      if (comp.rows[0]) {
        ctx.companyId = comp.rows[0].company_id;
      }
    }
  } else if (role === USER_ROLES.ADMIN) {
    // ADMIN has global access and does not require extra context fields.
  }
  return ctx;
}

/**
 * JWT payload (sub + claims) for login/register.
 * @param {string} userId
 */
export async function getTokenPayloadByUserId(userId) {
  const ctx = await getUserContextByUserId(userId);
  if (!ctx) {
    return null;
  }
  return {
    sub: ctx.id,
    role: ctx.role,
    studentId: ctx.studentId,
    companyId: ctx.companyId,
    universityId: ctx.universityId,
  };
}
