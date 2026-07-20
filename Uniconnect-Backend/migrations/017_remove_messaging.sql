-- Remove all messaging features from existing databases:
-- direct messages, account-access messages, intern messages,
-- and the application company-message columns.
DROP TABLE IF EXISTS direct_messages CASCADE;
DROP TABLE IF EXISTS account_access_messages CASCADE;
DROP TABLE IF EXISTS intern_messages CASCADE;

ALTER TABLE applications DROP COLUMN IF EXISTS company_message;
ALTER TABLE applications DROP COLUMN IF EXISTS company_message_at;
