-- Student-facing fields used to filter and rank internship recommendations.
-- Run after prior migrations; safe to re-run.

ALTER TABLE students ADD COLUMN IF NOT EXISTS preferred_location TEXT;

ALTER TABLE students ADD COLUMN IF NOT EXISTS internship_type_preference VARCHAR(20) NOT NULL DEFAULT 'ANY';

ALTER TABLE students ADD COLUMN IF NOT EXISTS career_interests_keywords TEXT;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_internship_type_preference_chk;

ALTER TABLE students
    ADD CONSTRAINT students_internship_type_preference_chk
    CHECK (
        internship_type_preference IS NULL
        OR internship_type_preference IN ('ONSITE', 'ONLINE', 'MIXED', 'ANY')
    );

COMMENT ON COLUMN students.preferred_location IS 'City/region/country (free text). Matched loosely against internship location + title + description.';
COMMENT ON COLUMN students.internship_type_preference IS 'ANY = use CV-derived preference; otherwise hard filter + score boost for ONSITE/ONLINE/MIXED.';
COMMENT ON COLUMN students.career_interests_keywords IS 'Comma-separated topics (e.g. backend, fintech). Used for lexical match in recommendations.';
