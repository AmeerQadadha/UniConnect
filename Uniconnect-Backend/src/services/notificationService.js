import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

/**
 * @param {string[]} userIds
 * @param {{ title: string, body?: string|null, payload?: object|null }} input
 */
export async function createNotifications(userIds, input) {
  const unique = [...new Set(userIds.filter(Boolean))];
  if (unique.length === 0) return [];

  const title = String(input.title ?? "").trim();
  if (!title) return [];

  const body = input.body == null ? null : String(input.body).trim().slice(0, 4000);
  const payload = input.payload ?? null;

  const values = [];
  const params = [];
  let p = 1;
  for (const userId of unique) {
    values.push(`($${p++}, $${p++}, $${p++}, $${p++})`);
    params.push(userId, title, body, payload ? JSON.stringify(payload) : null);
  }

  const { rows } = await query(
    `INSERT INTO notifications (user_id, title, body, payload)
     VALUES ${values.join(", ")}
     RETURNING id, user_id, title, body, payload, read_at, created_at`,
    params
  );
  return rows;
}

/**
 * Fire-and-forget wrapper — never breaks the caller.
 * @param {() => Promise<void>} fn
 */
export async function safeNotify(fn) {
  try {
    await fn();
  } catch (err) {
    console.error("[notifications]", err);
  }
}

/**
 * @param {string} userId
 * @param {{ limit?: number }} [opts]
 */
export async function listNotifications(userId, opts = {}) {
  const limit = Math.min(Math.max(1, opts.limit ?? 50), 100);
  const { rows } = await query(
    `SELECT id, title, body, payload, read_at, created_at
       FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2`,
    [userId, limit]
  );
  return rows.map(mapNotificationRow);
}

/**
 * @param {string} userId
 */
export async function getUnreadCount(userId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count
       FROM notifications
      WHERE user_id = $1 AND read_at IS NULL`,
    [userId]
  );
  return rows[0]?.count ?? 0;
}

/**
 * @param {string} userId
 * @param {string} notificationId
 */
export async function markNotificationRead(userId, notificationId) {
  const { rows } = await query(
    `UPDATE notifications
        SET read_at = COALESCE(read_at, now())
      WHERE id = $1 AND user_id = $2
      RETURNING id`,
    [notificationId, userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Notification not found");
  }
  return { ok: true };
}

/**
 * @param {string} userId
 */
export async function markAllNotificationsRead(userId) {
  await query(
    `UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL`,
    [userId]
  );
  return { ok: true };
}

/**
 * @param {import('pg').QueryResultRow} row
 */
function mapNotificationRow(row) {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    payload: row.payload ?? null,
    readAt: row.read_at,
    isRead: Boolean(row.read_at),
    createdAt: row.created_at,
  };
}
