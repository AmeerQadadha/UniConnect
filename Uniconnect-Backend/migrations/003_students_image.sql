-- Student profile photo: URL or data URL (e.g. base64) stored as TEXT.
ALTER TABLE students ADD COLUMN IF NOT EXISTS image TEXT;
