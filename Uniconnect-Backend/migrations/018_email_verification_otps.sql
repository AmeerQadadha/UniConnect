-- Email OTP verification for sign-up (Resend).
CREATE TABLE IF NOT EXISTS email_verification_otps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'signup',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 5,
  expires_at TIMESTAMPTZ NOT NULL,
  verified_at TIMESTAMPTZ,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_verification_otps_email_created_idx
  ON email_verification_otps (email, created_at DESC);

CREATE INDEX IF NOT EXISTS email_verification_otps_email_active_idx
  ON email_verification_otps (email, purpose)
  WHERE verified_at IS NULL AND consumed_at IS NULL;
