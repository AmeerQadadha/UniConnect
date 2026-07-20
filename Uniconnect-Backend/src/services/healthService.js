import { query } from "../config/db.js";

/**
 * @returns {Promise<{ database: "ok" | "error" }>}
 */
export async function checkDb() {
  try {
    await query("SELECT 1 AS n");
    return { database: "ok" };
  } catch {
    return { database: "error" };
  }
}

/**
 * @returns {Promise<{ ok: true, now: string } | { ok: false, error: string }>}
 */
export async function checkDbNow() {
  try {
    const { rows } = await query("SELECT NOW() AS now");
    return { ok: true, now: String(rows[0].now) };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
}
