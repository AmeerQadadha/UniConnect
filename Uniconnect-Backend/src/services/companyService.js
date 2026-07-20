import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";

/**
 * @param {string} companyId
 */
export async function getCompanyById(companyId) {
  const { rows } = await query(
    `SELECT c.*,
            cu.user_id AS owner_user_id,
            u.email AS contact_email
     FROM companies c
     LEFT JOIN company_users cu ON cu.company_id = c.id
     LEFT JOIN users u ON u.id = cu.user_id
     WHERE c.id = $1
     ORDER BY cu.created_at ASC NULLS LAST
     LIMIT 1`,
    [companyId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Company not found");
  }
  return rows[0];
}

/**
 * @param {string} companyId
 * @param {object} body
 */
export async function updateCompany(companyId, body) {
  await getCompanyById(companyId);
  const map = {
    name: "name",
    description: "description",
    industry: "industry",
    location: "location",
    website: "website",
    image: "image",
  };
  const sets = [];
  const vals = [];
  let p = 1;
  for (const [k, col] of Object.entries(map)) {
    if (body[k] !== undefined) {
      sets.push(`${col} = $${p++}`);
      if (k === "location") {
        vals.push(body[k] === "" || body[k] == null ? null : String(body[k]).trim().slice(0, 500));
      } else if (k === "image") {
        vals.push(body[k] === "" || body[k] == null ? null : String(body[k]));
      } else {
        vals.push(body[k]);
      }
    }
  }
  if (sets.length === 0) {
    return getCompanyById(companyId);
  }
  sets.push("updated_at = now()");
  const wherePh = p;
  vals.push(companyId);
  await query(`UPDATE companies SET ${sets.join(", ")} WHERE id = $${wherePh}`, vals);
  return getCompanyById(companyId);
}

/**
 * Public company profile by id (for non-company viewers).
 * @param {string} companyId
 */
export async function getPublicCompanyById(companyId) {
  const { rows } = await query(
    `SELECT c.id,
            c.name,
            c.description,
            c.industry,
            c.location,
            c.website,
            c.image,
            c.created_at,
            u.email AS contact_email
     FROM companies c
     LEFT JOIN company_users cu ON cu.company_id = c.id
     LEFT JOIN users u ON u.id = cu.user_id
     WHERE c.id = $1
     ORDER BY cu.created_at ASC NULLS LAST
     LIMIT 1`,
    [companyId]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Company not found");
  }
  return rows[0];
}
