-- Company notes to students when moving applications to interview, accepted, or rejected.
ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS company_message TEXT,
  ADD COLUMN IF NOT EXISTS company_message_at TIMESTAMPTZ;
