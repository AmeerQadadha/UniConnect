-- Add ADMIN role and approval workflow for coordinator accounts.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'user_role'
      AND e.enumlabel = 'ADMIN'
  ) THEN
    ALTER TYPE user_role ADD VALUE 'ADMIN';
  END IF;
END $$;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'APPROVED'
    CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED')),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Coordinator accounts should require approval.
UPDATE users
SET approval_status = 'PENDING',
    approved_at = NULL,
    approved_by_user_id = NULL
WHERE role IN ('UNIVERSITY_COORDINATOR', 'INTERNSHIP_COORDINATOR')
  AND approval_status = 'APPROVED';
