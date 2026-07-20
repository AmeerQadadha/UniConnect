ALTER TABLE internship_placements
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS completed_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS uni_mark NUMERIC(5, 2),
    ADD COLUMN IF NOT EXISTS uni_mark_notes TEXT,
    ADD COLUMN IF NOT EXISTS uni_marked_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS uni_marked_by_user_id UUID REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE internship_placements DROP CONSTRAINT IF EXISTS internship_placements_uni_mark_range;
ALTER TABLE internship_placements
    ADD CONSTRAINT internship_placements_uni_mark_range
    CHECK (uni_mark IS NULL OR (uni_mark >= 0 AND uni_mark <= 100));
