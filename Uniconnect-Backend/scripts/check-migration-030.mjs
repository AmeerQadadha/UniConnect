import "dotenv/config";
import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.join(__dirname, "..", "migrations", "030_attendance_unique_and_revisions.sql");

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("DATABASE_URL is not set in .env");
  process.exit(1);
}

const masked = dbUrl.replace(/:([^:@/]+)@/, ":****@");
console.log("Using DATABASE_URL:", masked);

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();

try {
  const check = await client.query(
    "SELECT to_regclass('public.internship_attendance_record_revisions') AS revisions_table"
  );
  const exists = check.rows[0]?.revisions_table;
  console.log("revisions_table:", exists || "(missing)");

  if (!exists) {
    console.log("Applying migration 030...");
    const sql = fs.readFileSync(migrationPath, "utf8");
    await client.query(sql);
    console.log("Migration 030 applied.");
  } else {
    console.log("Migration 030 already applied.");
  }

  const verify = await client.query(
    "SELECT to_regclass('public.internship_attendance_record_revisions') AS revisions_table"
  );
  console.log("After check revisions_table:", verify.rows[0]?.revisions_table);
} finally {
  await client.end();
}
