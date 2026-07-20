-- Account lock controls.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS account_locked BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS account_locked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS account_locked_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_lock_reason TEXT;
