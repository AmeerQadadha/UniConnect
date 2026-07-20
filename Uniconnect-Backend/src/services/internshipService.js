import { query } from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import {
  notifyInternshipCreated,
  notifyInternshipDeleted,
  notifyInternshipStatusChanged,
} from "./notificationEvents.js";

/**
 * @param {object} [opts]
 * @param {string} [opts.status] "open" (default), "draft" | "closed" | "cancelled", or "all"
 * @param {number} [opts.limit]
 * @param {number} [opts.offset]
 */
export async function listInternships({ status = "open", limit = 20, offset = 0 } = {}) {
  const l = Math.min(Math.max(1, limit), 100);
  const o = Math.max(0, offset);
  const base = `SELECT i.*, c.name AS company_name, c.image AS company_image
     FROM internships i
     JOIN companies c ON c.id = i.company_id`;
  if (status === "all") {
    const { rows } = await query(
      `${base} ORDER BY i.created_at DESC LIMIT $1 OFFSET $2`,
      [l, o]
    );
    return rows;
  }
  const { rows } = await query(
    `${base} WHERE i.status = $1 ORDER BY i.created_at DESC LIMIT $2 OFFSET $3`,
    [status, l, o]
  );
  return rows;
}

/**
 * @param {string} companyId
 * @param {object} [opts]
 * @param {string} [opts.status] "open" (default), "draft" | "closed" | "cancelled", or "all"
 * @param {number} [opts.limit]
 * @param {number} [opts.offset]
 */
export async function listInternshipsByCompany(companyId, { status = "open", limit = 100, offset = 0 } = {}) {
  const l = Math.min(Math.max(1, limit), 100);
  const o = Math.max(0, offset);
  const base = `SELECT i.*, c.name AS company_name, c.image AS company_image
     FROM internships i
     JOIN companies c ON c.id = i.company_id
     WHERE i.company_id = $1`;
  if (status === "all") {
    const { rows } = await query(
      `${base} ORDER BY i.created_at DESC LIMIT $2 OFFSET $3`,
      [companyId, l, o]
    );
    return rows;
  }
  const { rows } = await query(
    `${base} AND i.status = $2 ORDER BY i.created_at DESC LIMIT $3 OFFSET $4`,
    [companyId, status, l, o]
  );
  return rows;
}

/**
 * @param {string} id
 */
export async function getInternshipById(id) {
  const { rows } = await query(
    `SELECT i.*, c.name AS company_name, c.image AS company_image
     FROM internships i
     JOIN companies c ON c.id = i.company_id
     WHERE i.id = $1`,
    [id]
  );
  if (rows.length === 0) {
    throw new AppError(404, "NOT_FOUND", "Internship not found");
  }
  return rows[0];
}

/**
 * @param {string} companyId
 * @param {object} body
 */
export async function createInternship(companyId, body) {
  const { rows } = await query(
    `INSERT INTO internships (
       company_id, university_id, title, description, requirements, location,
       internship_type, start_date, end_date, application_deadline, status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      companyId,
      body.universityId ?? null,
      body.title,
      body.description ?? null,
      body.requirements ?? null,
      body.location ?? null,
      body.internshipType || "ONSITE",
      body.startDate ?? null,
      body.endDate ?? null,
      body.applicationDeadline ?? null,
      body.status ?? "draft",
    ]
  );
  const created = rows[0];
  await notifyInternshipCreated(created.id, created.title, companyId, created.status);
  return created;
}

/**
 * @param {string} companyId
 * @param {string} id
 * @param {object} body
 */
export async function updateInternship(companyId, id, body) {
  const existing = await getInternshipByIdForCompany(companyId, id);
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Internship not found");
  }
  const map = {
    title: "title",
    description: "description",
    requirements: "requirements",
    location: "location",
    internshipType: "internship_type",
    startDate: "start_date",
    endDate: "end_date",
    applicationDeadline: "application_deadline",
    universityId: "university_id",
    status: "status",
  };
  const sets = [];
  const vals = [];
  let p = 1;
  for (const [k, col] of Object.entries(map)) {
    if (body[k] !== undefined) {
      sets.push(`${col} = $${p++}`);
      vals.push(body[k]);
    }
  }
  if (sets.length === 0) {
    return existing;
  }
  sets.push("updated_at = now()");
  const idPh = p;
  const compPh = p + 1;
  vals.push(id, companyId);
  const { rows } = await query(
    `UPDATE internships SET ${sets.join(", ")} WHERE id = $${idPh} AND company_id = $${compPh} RETURNING *`,
    vals
  );
  const updated = rows[0] ?? existing;
  if (body.status !== undefined && body.status !== existing.status) {
    await notifyInternshipStatusChanged(id, existing.status, updated.status);
  }
  return updated;
}

/**
 * @param {string} companyId
 * @param {string} id
 */
export async function deleteInternship(companyId, id) {
  await notifyInternshipDeleted(id);
  const r = await query(
    "DELETE FROM internships WHERE id = $1 AND company_id = $2 RETURNING id",
    [id, companyId]
  );
  if (r.rowCount === 0) {
    throw new AppError(404, "NOT_FOUND", "Internship not found");
  }
}

/**
 * @param {string} companyId
 * @param {string} id
 */
async function getInternshipByIdForCompany(companyId, id) {
  const { rows } = await query("SELECT * FROM internships WHERE id = $1 AND company_id = $2", [id, companyId]);
  return rows[0] ?? null;
}
