-- Add company_id to intern coordinators (link them to a company)
ALTER TABLE uni_coordinators ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies (id) ON DELETE SET NULL;

-- Add status to placements to track active vs completed
ALTER TABLE internship_placements ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'terminated'));

-- Add progress notes
ALTER TABLE internship_placements ADD COLUMN IF NOT EXISTS progress_notes TEXT;
