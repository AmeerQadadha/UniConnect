ALTER TABLE internship_assignments
    ADD COLUMN IF NOT EXISTS submissions_closed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS internship_assignments_submissions_closed_at_idx
    ON internship_assignments (submissions_closed_at)
    WHERE submissions_closed_at IS NOT NULL;
