import { query } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { hashPassword } from "../utils/password.js";

function normalizeEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

/**
 * Creates/updates admin user from env when credentials are provided.
 */
export async function ensureAdminFromEnv() {
  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const password = String(process.env.ADMIN_PASSWORD ?? "");
  const displayName = String(process.env.ADMIN_DISPLAY_NAME ?? "Platform Admin").trim() || "Platform Admin";

  if (!email || !password) {
    return;
  }

  const passwordHash = await hashPassword(password);
  const { rows } = await query("SELECT id FROM users WHERE email = $1", [email]);
  if (rows.length === 0) {
    await query(
      `INSERT INTO users
         (email, password_hash, display_name, role, approval_status, approved_at)
       VALUES ($1, $2, $3, $4, 'APPROVED', now())`,
      [email, passwordHash, displayName, USER_ROLES.ADMIN]
    );
    // eslint-disable-next-line no-console
    console.log(`[admin] created admin user: ${email}`);
    return;
  }

  await query(
    `UPDATE users
     SET password_hash = $1,
         display_name = $2,
         role = $3,
         approval_status = 'APPROVED',
         approved_at = COALESCE(approved_at, now()),
         rejection_reason = NULL,
         updated_at = now()
     WHERE email = $4`,
    [passwordHash, displayName, USER_ROLES.ADMIN, email]
  );
  // eslint-disable-next-line no-console
  console.log(`[admin] synced admin user: ${email}`);
}
