// Pool config only — `import "dotenv/config"` in server.js must run before this module loads.
import pg from "pg";
const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("Missing DATABASE_URL. Set it in .env (URL-encode @ in the password, e.g. %40).");
}

if (process.env.DEBUG_DB === "true") {
  // eslint-disable-next-line no-console
  console.log(process.env.DATABASE_URL);
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * @param {string} text
 * @param {unknown[]} [params]
 */
export async function query(text, params) {
  return pool.query(text, params);
}

/**
 * @param {(client: import("pg").PoolClient) => Promise<unknown>} fn
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
