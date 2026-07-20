# UniConnect Backend

Express + PostgreSQL API. Schema matches the repo’s `DB.sql` (project root: `../DB.sql`).

### API v1 (current): no JWT on routes

Mutating routes and “me”/application routes expect an **`X-User-Id` header** set to a `users.id` UUID (no password). Resolve the id after `POST /api/v1/auth/register` or from the DB. Register/login still return a **JWT** for a future v2; `src/middlewares/auth.js` (`authenticate`) is kept for that. See `src/middlewares/userContextFromHeader.js`.

## Setup

1. Create a PostgreSQL database and apply the schema: `psql -f ../DB.sql` (from your own connection context). `DB.sql` already combines the base schema plus migrations.

2. Insert at least one `universities` row (required for coordinator registration):

   ```sql
   INSERT INTO universities (name, country, city) VALUES ('Demo University', 'US', 'NYC') RETURNING id;
   ```

3. Copy [`.env.example`](./.env.example) to `.env` and set `PG*` or `DATABASE_URL`, and a strong `JWT_SECRET`.

4. Install and run (from this folder):

   ```bash
   npm install
   npm start
   ```

5. **Smoke test:** `GET http://localhost:4000/health` — should return `status: ok` and `database: ok` when PostgreSQL is reachable. If the DB is down, you get `503` with `database: error`.

6. **Swagger UI:** [http://localhost:4000/api-docs](http://localhost:4000/api-docs) — v1 does **not** use the **Authorize** JWT button for API calls. For routes that document the **`X-User-Id`** parameter, add that header in **Try it out** (your `users.id` UUID). Public without the header: `GET /health`, `GET/POST /api/v1/auth/*`, and listing/reading internships.

## API base

- Versioned API: `/api/v1/...`
- OpenAPI document: [http://localhost:4000/api-docs.json](http://localhost:4000/api-docs.json)

## Roles & flows

- **STUDENT** — `POST /api/v1/students/cv` or `POST /api/v1/students/cv/file` to create a `cv_files` row, then `POST /api/v1/applications` with `internshipId` + `cvFileId` when the internship is `open`. With `OPENAI_API_KEY` set, uploaded CVs are analyzed in the background; `GET /api/v1/students/internships/recommendations` scores overlap between `cv_file_skills` and `internship_skills`, plus a small text overlap boost from `analysis_json`. If match scores look wrong after a backend change, call `POST /api/v1/students/cv/:id/analyze` once to rebuild `cv_file_skills` with updated canonical skill matching.
- **COMPANY** — `company_id` is taken from `company_users` (not from the request body) for internship CRUD.
- **Coordinators** — `UNIVERSITY_COORDINATOR` and `INTERNSHIP_COORDINATOR` require a valid existing `universities.id` at register; no automatic university creation.

## Application status rules

- **Student** may set status to **WITHDRAWN** only, from `PENDING` or `INTERVIEW_SCHEDULED`.
- **Company** (owning the internship) may: `PENDING` → `INTERVIEW_SCHEDULED` → `ACCEPTED` or `REJECTED` (no skipped states).

## Development

- `npm run dev` — runs `node --watch server.js` (Node 18+)
