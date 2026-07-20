ALTER TABLE students ADD COLUMN IF NOT EXISTS gpa NUMERIC(4,2);
ALTER TABLE students ADD COLUMN IF NOT EXISTS study_year SMALLINT;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 100));

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_study_year_range;
ALTER TABLE students
    ADD CONSTRAINT students_study_year_range CHECK (study_year IS NULL OR (study_year >= 1 AND study_year <= 10));

ALTER TABLE applications ADD COLUMN IF NOT EXISTS cover_letter TEXT NOT NULL DEFAULT '';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS availability TEXT;
