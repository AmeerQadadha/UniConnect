import { query } from "../config/db.js";

/**
 * @returns {Promise<Array<{ id: string, name: string, country: string | null, city: string | null, createdAt: string, updatedAt: string }>>}
 */
export async function listUniversities() {
  const { rows } = await query(
    `SELECT id, name, country, city, created_at, updated_at
     FROM universities
     ORDER BY name ASC`
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country,
    city: r.city,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}
