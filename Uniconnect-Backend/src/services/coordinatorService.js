import { query } from "../config/db.js";
import { USER_ROLES } from "../constants/roles.js";
import { AppError } from "../utils/AppError.js";

export async function getCoordinatorProfileByUserId(userId) {
  const { rows } = await query(
    `SELECT u.id AS user_id,
            u.email,
            u.display_name,
            u.profile_image,
            u.role,
            uc.department,
            uc.university_id,
            uni.name AS university_name,
            uc.company_id,
            comp.name AS company_name
     FROM users u
     LEFT JOIN uni_coordinators uc ON uc.user_id = u.id
     LEFT JOIN universities uni ON uni.id = uc.university_id
     LEFT JOIN companies comp ON comp.id = uc.company_id
     WHERE u.id = $1`,
    [userId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Coordinator profile not found");
  }
  const row = rows[0];
  if (row.role !== USER_ROLES.UNIVERSITY_COORDINATOR && row.role !== USER_ROLES.INTERNSHIP_COORDINATOR) {
    throw new AppError(403, "FORBIDDEN", "Coordinator context required");
  }
  return {
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    profileImage: row.profile_image ?? null,
    role: row.role,
    department: row.department,
    universityId: row.university_id,
    universityName: row.university_name,
    companyId: row.company_id,
    companyName: row.company_name,
  };
}

/**
 * @param {string} userId
 * @param {{ displayName?: string|null, profileImage?: string|null }} body
 */
export async function updateCoordinatorProfileByUserId(userId, body) {
  const sets = [];
  const vals = [];
  let p = 1;

  if (body.displayName !== undefined) {
    sets.push(`display_name = $${p++}`);
    vals.push(body.displayName == null || body.displayName === "" ? null : String(body.displayName).trim().slice(0, 200));
  }
  if (body.profileImage !== undefined) {
    sets.push(`profile_image = $${p++}`);
    vals.push(body.profileImage == null || body.profileImage === "" ? null : String(body.profileImage));
  }
  if (sets.length > 0) {
    sets.push("updated_at = now()");
    vals.push(userId);
    await query(`UPDATE users SET ${sets.join(", ")} WHERE id = $${p}`, vals);
  }
  return getCoordinatorProfileByUserId(userId);
}
