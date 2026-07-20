import "dotenv/config";
import { getAttendanceForCompanyCoordinator } from "../src/services/internService.js";
import { pool } from "../src/config/db.js";

const userRes = await pool.query(
  `SELECT u.id AS user_id
   FROM users u
   WHERE u.email = 'intern.coord.pixelwave@demo.uniconnect.ps'
   LIMIT 1`
);
const userId = userRes.rows[0]?.user_id;
console.log("userId:", userId);

try {
  const rows = await getAttendanceForCompanyCoordinator(userId);
  console.log("attendance rows:", rows.length);
} catch (err) {
  console.error("service error:", err.message);
}

await pool.end();
