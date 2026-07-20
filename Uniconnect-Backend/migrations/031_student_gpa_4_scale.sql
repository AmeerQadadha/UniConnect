-- Convert legacy 0–100 GPAs to 0–4 scale and tighten constraint.
UPDATE students
SET gpa = ROUND((gpa / 100.0) * 4, 2)
WHERE gpa IS NOT NULL AND gpa > 4;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4));
