import "dotenv/config";
import { query, pool } from "../src/config/db.js";

const reg = await query(
  "SELECT current_database() AS db, current_schema() AS schema, to_regclass('public.internship_attendance_record_revisions') AS revisions_table"
);
console.log("connection:", reg.rows[0]);

try {
  const join = await query(
    `SELECT ar.id
     FROM internship_attendance_records ar
     LEFT JOIN LATERAL (
       SELECT rev.previous_status, rev.previous_notes, rev.revised_at
       FROM internship_attendance_record_revisions rev
       WHERE rev.attendance_record_id = ar.id
       ORDER BY rev.revised_at DESC
       LIMIT 1
     ) latest_rev ON true
     LIMIT 1`
  );
  console.log("lateral join ok, rows:", join.rowCount);
} catch (err) {
  console.error("lateral join failed:", err.message);
}

await pool.end();
