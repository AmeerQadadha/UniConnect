-- Company notes when updating coordinator recommendation status (interview / accept / reject).
ALTER TABLE coordinator_company_recommendations
  ADD COLUMN IF NOT EXISTS company_message TEXT,
  ADD COLUMN IF NOT EXISTS company_message_at TIMESTAMPTZ;
