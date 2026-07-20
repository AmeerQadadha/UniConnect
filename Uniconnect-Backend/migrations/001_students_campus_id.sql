
ALTER TABLE students ADD COLUMN IF NOT EXISTS student_university_id TEXT;

UPDATE students
SET student_university_id = COALESCE(NULLIF(btrim(student_university_id), ''), 'legacy-' || user_id::text)
WHERE student_university_id IS NULL OR btrim(student_university_id) = '';

UPDATE students s
SET university_id = (SELECT id FROM universities ORDER BY created_at ASC LIMIT 1)
WHERE s.university_id IS NULL;

ALTER TABLE students ALTER COLUMN university_id SET NOT NULL;
ALTER TABLE students ALTER COLUMN student_university_id SET NOT NULL;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_university_student_campus_unique;
ALTER TABLE students ADD CONSTRAINT students_university_student_campus_unique
    UNIQUE (university_id, student_university_id);

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_university_id_fkey;
ALTER TABLE students
    ADD CONSTRAINT students_university_id_fkey
    FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT;
