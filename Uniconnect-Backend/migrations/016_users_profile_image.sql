-- Profile image for coordinator/admin accounts (and future shared use).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS profile_image TEXT;
