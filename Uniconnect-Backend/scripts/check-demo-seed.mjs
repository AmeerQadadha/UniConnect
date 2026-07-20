import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const queries = {
  demoCompanies: `SELECT id, name FROM companies WHERE id::text LIKE 'e3020002%' ORDER BY name`,
  demoInternships: `SELECT count(*)::int AS n FROM internships WHERE id::text LIKE 'e3020004%'`,
  demoStudents: `SELECT count(*)::int AS n FROM students WHERE id::text LIKE 'e3030002%'`,
  demoApplications: `SELECT count(*)::int AS n FROM applications WHERE id::text LIKE 'e3020006%'`,
  pixelwaveLogin: `SELECT u.email, u.role, u.approval_status, cu.company_id, c.name AS company_name
    FROM users u
    JOIN company_users cu ON cu.user_id = u.id
    JOIN companies c ON c.id = cu.company_id
    WHERE u.email = 'hr.pixelwave@demo.uniconnect.ps'`,
  appsPerDemoCompany: `
    SELECT c.name, count(a.id)::int AS applications
    FROM companies c
    LEFT JOIN internships i ON i.company_id = c.id AND i.id::text LIKE 'e3020004%'
    LEFT JOIN applications a ON a.internship_id = i.id
    WHERE c.id::text LIKE 'e3020002%'
    GROUP BY c.id, c.name
    ORDER BY c.name`,
  userCompanies: `SELECT u.email, c.name FROM users u JOIN company_users cu ON cu.user_id = u.id JOIN companies c ON c.id = cu.company_id WHERE u.role = 'COMPANY' ORDER BY u.email LIMIT 15`,
  scopeSystems: `
    SELECT u.email, c.name,
      (SELECT count(*)::int FROM internships i WHERE i.company_id = c.id) AS posts,
      (SELECT count(*)::int FROM applications a JOIN internships i ON i.id = a.internship_id WHERE i.company_id = c.id) AS apps
    FROM users u
    JOIN company_users cu ON cu.user_id = u.id
    JOIN companies c ON c.id = cu.company_id
    WHERE u.email = 'ameerqadadha7@gmail.com'`,
  bulkDemoUsers: `SELECT email FROM users WHERE email IN ('student001@birzeit.edu.ps', 'hr.company001@demo.uniconnect.ps', 'intern.coord001@alquds.edu')`,
};

for (const [label, sql] of Object.entries(queries)) {
  const { rows } = await client.query(sql);
  console.log(`\n=== ${label} ===`);
  console.log(JSON.stringify(rows, null, 2));
}

await client.end();
