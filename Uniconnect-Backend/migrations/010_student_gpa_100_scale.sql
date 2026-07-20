ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 100));
