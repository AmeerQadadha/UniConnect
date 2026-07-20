import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

export async function getAccountAccessState(userId) {
  const { rows } = await query(
    `SELECT id, role, approval_status, account_locked, account_lock_reason, rejection_reason
     FROM users
     WHERE id = $1`,
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "USER_NOT_FOUND", "User not found");
  }
  const u = rows[0];
  return {
    userId: u.id,
    role: u.role,
    approvalStatus: u.approval_status,
    accountLocked: Boolean(u.account_locked),
    accountLockReason: u.account_lock_reason,
    rejectionReason: u.rejection_reason,
  };
}
