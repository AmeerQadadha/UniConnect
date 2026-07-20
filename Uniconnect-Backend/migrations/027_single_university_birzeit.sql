-- Merge all universities into Birzeit University only.
-- Run in pgAdmin / AdminSQL against your UniConnect database.
-- Safe to run once on an existing DB with Najah, Al-Quds, Hebron, etc.

BEGIN;

-- Canonical Birzeit row (stable ID used by the app)
INSERT INTO universities (id, name, country, city)
VALUES (
    'a0000000-0000-4000-8000-000000000001'::uuid,
    'Birzeit University',
    'Palestine',
    'Birzeit'
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    country = EXCLUDED.country,
    city = EXCLUDED.city,
    updated_at = now();

-- Avoid duplicate (university_id, student_university_id) when merging schools.
UPDATE students
SET student_university_id = 'legacy-' || SUBSTRING(REPLACE(university_id::text, '-', ''), 1, 8) || '-' || student_university_id,
    updated_at = now()
WHERE university_id <> 'a0000000-0000-4000-8000-000000000001'::uuid;

UPDATE students
SET university_id = 'a0000000-0000-4000-8000-000000000001'::uuid,
    updated_at = now()
WHERE university_id <> 'a0000000-0000-4000-8000-000000000001'::uuid;

UPDATE uni_coordinators
SET university_id = 'a0000000-0000-4000-8000-000000000001'::uuid,
    updated_at = now()
WHERE university_id <> 'a0000000-0000-4000-8000-000000000001'::uuid;

UPDATE internships
SET university_id = 'a0000000-0000-4000-8000-000000000001'::uuid,
    updated_at = now()
WHERE university_id IS NOT NULL
  AND university_id <> 'a0000000-0000-4000-8000-000000000001'::uuid;

DELETE FROM universities
WHERE id <> 'a0000000-0000-4000-8000-000000000001'::uuid;

COMMIT;

-- Verify (should return exactly 1 row: Birzeit University)
SELECT id, name, country, city FROM universities ORDER BY name;
