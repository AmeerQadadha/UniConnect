-- UniConnect schema

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ENUM types
CREATE TYPE user_role AS ENUM (
    'STUDENT',
    'COMPANY',
    'UNIVERSITY_COORDINATOR',
    'INTERNSHIP_COORDINATOR'
);

CREATE TYPE internship_type AS ENUM (
    'ONSITE',
    'ONLINE',
    'MIXED'
);

CREATE TYPE interview_status AS ENUM (
    'SCHEDULED',
    'COMPLETED',
    'CANCELLED',
    'DID_NOT_ATTEND'
);

CREATE TYPE application_status AS ENUM (
    'PENDING',
    'INTERVIEW_SCHEDULED',
    'ACCEPTED',
    'REJECTED',
    'WITHDRAWN'
);

CREATE TABLE universities (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    country         TEXT,
    city            TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE skills (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    slug            TEXT GENERATED ALWAYS AS (lower(trim(name))) STORED,
    category        TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT skills_name_unique UNIQUE (name)
);

CREATE UNIQUE INDEX skills_slug_unique ON skills (slug);
CREATE INDEX skills_name_trgm ON skills USING GIN (name gin_trgm_ops);

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           TEXT NOT NULL,
    password_hash   TEXT,
    display_name    TEXT,
    role            user_role NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE companies (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    description     TEXT,
    industry        TEXT,
    website         TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE students (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id                 UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    university_id           UUID NOT NULL REFERENCES universities (id) ON DELETE RESTRICT,
    student_university_id   TEXT NOT NULL,
    program                 TEXT,
    graduation_year         SMALLINT,
    gpa                     NUMERIC(4,2),
    study_year              SMALLINT,
    image                   TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT students_university_student_campus_unique UNIQUE (university_id, student_university_id),
    CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4)),
    CONSTRAINT students_study_year_range CHECK (study_year IS NULL OR (study_year >= 1 AND study_year <= 10))
);

CREATE TABLE company_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    company_id      UUID NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    role_in_company TEXT NOT NULL DEFAULT 'member',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT company_users_user_company_unique UNIQUE (user_id, company_id)
);

CREATE INDEX company_users_company_id_idx ON company_users (company_id);

CREATE TABLE uni_coordinators (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    university_id   UUID NOT NULL REFERENCES universities (id) ON DELETE CASCADE,
    department      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX uni_coordinators_university_id_idx ON uni_coordinators (university_id);

CREATE TABLE verification_documents (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role_at_upload     user_role NOT NULL,
    document_kind      TEXT,
    storage_key        TEXT NOT NULL,
    file_name          TEXT,
    mime_type          TEXT,
    file_size_bytes    BIGINT,
    review_status      TEXT NOT NULL DEFAULT 'pending'
        CHECK (review_status IN ('pending', 'approved', 'rejected')),
    reviewed_at        TIMESTAMPTZ,
    reviewer_user_id   UUID REFERENCES users (id) ON DELETE SET NULL,
    uploaded_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX verification_documents_user_id_idx ON verification_documents (user_id);

CREATE TABLE internships (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id           UUID NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    university_id        UUID REFERENCES universities (id) ON DELETE SET NULL,
    title                TEXT NOT NULL,
    description          TEXT,
    requirements         TEXT,
    location             TEXT,
    internship_type      internship_type NOT NULL DEFAULT 'ONSITE',
    start_date           DATE,
    end_date             DATE,
    application_deadline DATE,
    status               TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'open', 'closed', 'cancelled')),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX internships_company_id_idx ON internships (company_id);
CREATE INDEX internships_status_idx ON internships (status);
CREATE INDEX internships_title_trgm ON internships USING GIN (title gin_trgm_ops);
CREATE INDEX internships_requirements_trgm ON internships USING GIN (requirements gin_trgm_ops);

CREATE TABLE internship_skills (
    internship_id UUID NOT NULL REFERENCES internships (id) ON DELETE CASCADE,
    skill_id        UUID NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
    PRIMARY KEY (internship_id, skill_id)
);

CREATE INDEX internship_skills_skill_id_idx ON internship_skills (skill_id);

CREATE TABLE cv_files (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id       UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    storage_key      TEXT NOT NULL,
    file_name        TEXT,
    mime_type        TEXT,
    file_size_bytes  BIGINT,
    is_primary       BOOLEAN NOT NULL DEFAULT false,
    analysis_json    JSONB,
    analyzed_at      TIMESTAMPTZ,
    analysis_error   TEXT,
    analysis_version SMALLINT NOT NULL DEFAULT 1,
    uploaded_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX cv_files_student_id_idx ON cv_files (student_id);
CREATE INDEX cv_files_analysis_json_gin ON cv_files USING GIN (analysis_json jsonb_path_ops);

CREATE TABLE cv_file_skills (
    cv_file_id UUID NOT NULL REFERENCES cv_files (id) ON DELETE CASCADE,
    skill_id   UUID NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
    PRIMARY KEY (cv_file_id, skill_id)
);

CREATE INDEX cv_file_skills_cv_file_id_idx ON cv_file_skills (cv_file_id);
CREATE INDEX cv_file_skills_skill_id_idx ON cv_file_skills (skill_id);

CREATE TABLE applications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    internship_id   UUID NOT NULL REFERENCES internships (id) ON DELETE CASCADE,
    cv_file_id      UUID NOT NULL REFERENCES cv_files (id) ON DELETE RESTRICT,
    cover_letter    TEXT NOT NULL DEFAULT '',
    availability    TEXT,
    status          application_status NOT NULL DEFAULT 'PENDING',
    applied_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT applications_student_internship_unique UNIQUE (student_id, internship_id)
);

CREATE INDEX applications_student_id_idx ON applications (student_id);
CREATE INDEX applications_internship_id_idx ON applications (internship_id);
CREATE INDEX applications_cv_file_id_idx ON applications (cv_file_id);
CREATE INDEX applications_status_idx ON applications (status);

CREATE TABLE interviews (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id   UUID NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    scheduled_at     TIMESTAMPTZ,
    duration_minutes INTEGER,
    location_or_link TEXT,
    status           interview_status NOT NULL DEFAULT 'SCHEDULED',
    notes            TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX interviews_application_id_idx ON interviews (application_id);

CREATE TABLE internship_placements (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    application_id  UUID NOT NULL UNIQUE REFERENCES applications (id) ON DELETE CASCADE,
    start_date      DATE,
    end_date        DATE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE evaluations (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_id     UUID NOT NULL REFERENCES internship_placements (id) ON DELETE CASCADE,
    reviewer_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    rating           SMALLINT CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    feedback         TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX evaluations_placement_id_idx ON evaluations (placement_id);

CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       TEXT,
    body        TEXT,
    payload     JSONB,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notifications_user_unread_idx ON notifications (user_id, read_at);

CREATE TABLE saved_internships (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id     UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    internship_id  UUID NOT NULL REFERENCES internships (id) ON DELETE CASCADE,
    saved_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT saved_internships_student_internship_unique UNIQUE (student_id, internship_id)
);

CREATE INDEX saved_internships_student_id_idx ON saved_internships (student_id);

-- AI skills
CREATE TABLE student_skills (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id    UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    skill_id      UUID NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
    source        TEXT NOT NULL CHECK (source IN ('ai', 'manual', 'import')),
    confidence    NUMERIC(5, 4) CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
    extracted_at  TIMESTAMPTZ,
    cv_file_id    UUID REFERENCES cv_files (id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT student_skills_student_skill_unique UNIQUE (student_id, skill_id)
);

CREATE INDEX student_skills_skill_id_idx ON student_skills (skill_id);
CREATE INDEX student_skills_student_confidence_idx ON student_skills (student_id, confidence DESC);

CREATE OR REPLACE FUNCTION check_application_cv_same_student()
RETURNS TRIGGER AS $$
DECLARE
    cv_owner UUID;
BEGIN
    SELECT student_id INTO cv_owner FROM cv_files WHERE id = NEW.cv_file_id;
    IF cv_owner IS DISTINCT FROM NEW.student_id THEN
        RAISE EXCEPTION 'cv_file_id must belong to the application student_id';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_applications_cv_same_student
    BEFORE INSERT OR UPDATE OF cv_file_id, student_id ON applications
    FOR EACH ROW
    EXECUTE PROCEDURE check_application_cv_same_student();

-- Seed universities (stable IDs for dev / coordinator signup)
INSERT INTO universities (id, name, country, city) VALUES
    ('a0000000-0000-4000-8000-000000000001'::uuid, 'Birzeit University', 'Palestine', 'Birzeit')
ON CONFLICT (id) DO NOTHING;

-- =========================
-- Migrations (combined)
-- =========================

-- 001_students_campus_id.sql
ALTER TABLE students ADD COLUMN IF NOT EXISTS student_university_id TEXT;

UPDATE students
SET student_university_id = COALESCE(NULLIF(btrim(student_university_id), ''), 'legacy-' || user_id::text)
WHERE student_university_id IS NULL OR btrim(student_university_id) = '';

UPDATE students s
SET university_id = (SELECT id FROM universities ORDER BY created_at ASC LIMIT 1)
WHERE s.university_id IS NULL;

ALTER TABLE students ALTER COLUMN university_id SET NOT NULL;
ALTER TABLE students ALTER COLUMN student_university_id SET NOT NULL;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_university_student_campus_unique;
ALTER TABLE students ADD CONSTRAINT students_university_student_campus_unique
    UNIQUE (university_id, student_university_id);

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_university_id_fkey;
ALTER TABLE students
    ADD CONSTRAINT students_university_id_fkey
    FOREIGN KEY (university_id) REFERENCES universities (id) ON DELETE RESTRICT;

-- 002_application_profile_fields.sql
ALTER TABLE students ADD COLUMN IF NOT EXISTS gpa NUMERIC(4,2);
ALTER TABLE students ADD COLUMN IF NOT EXISTS study_year SMALLINT;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4));

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_study_year_range;
ALTER TABLE students
    ADD CONSTRAINT students_study_year_range CHECK (study_year IS NULL OR (study_year >= 1 AND study_year <= 10));

ALTER TABLE applications ADD COLUMN IF NOT EXISTS cover_letter TEXT NOT NULL DEFAULT '';
ALTER TABLE applications ADD COLUMN IF NOT EXISTS availability TEXT;

-- 003_students_image.sql
-- Student profile photo: URL or data URL (e.g. base64) stored as TEXT.
ALTER TABLE students ADD COLUMN IF NOT EXISTS image TEXT;

-- 004_cv_analysis_and_skills.sql
-- CV AI analysis storage + normalized skills for internship matching
ALTER TABLE cv_files ADD COLUMN IF NOT EXISTS analysis_json JSONB;
ALTER TABLE cv_files ADD COLUMN IF NOT EXISTS analyzed_at TIMESTAMPTZ;
ALTER TABLE cv_files ADD COLUMN IF NOT EXISTS analysis_error TEXT;
ALTER TABLE cv_files ADD COLUMN IF NOT EXISTS analysis_version SMALLINT NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS cv_file_skills (
    cv_file_id UUID NOT NULL REFERENCES cv_files (id) ON DELETE CASCADE,
    skill_id   UUID NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
    PRIMARY KEY (cv_file_id, skill_id)
);

CREATE INDEX IF NOT EXISTS cv_file_skills_cv_file_id_idx ON cv_file_skills (cv_file_id);
CREATE INDEX IF NOT EXISTS cv_file_skills_skill_id_idx ON cv_file_skills (skill_id);
CREATE INDEX IF NOT EXISTS cv_files_analysis_json_gin ON cv_files USING GIN (analysis_json jsonb_path_ops);

-- 005_student_recommendation_preferences.sql
-- Student-facing fields used to filter and rank internship recommendations.
-- Run after prior migrations; safe to re-run.
ALTER TABLE students ADD COLUMN IF NOT EXISTS preferred_location TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS internship_type_preference VARCHAR(20) NOT NULL DEFAULT 'ANY';
ALTER TABLE students ADD COLUMN IF NOT EXISTS career_interests_keywords TEXT;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_internship_type_preference_chk;
ALTER TABLE students
    ADD CONSTRAINT students_internship_type_preference_chk
    CHECK (
        internship_type_preference IS NULL
        OR internship_type_preference IN ('ONSITE', 'ONLINE', 'MIXED', 'ANY')
    );

COMMENT ON COLUMN students.preferred_location IS 'City/region/country (free text). Matched loosely against internship location + title + description.';
COMMENT ON COLUMN students.internship_type_preference IS 'ANY = use CV-derived preference; otherwise hard filter + score boost for ONSITE/ONLINE/MIXED.';
COMMENT ON COLUMN students.career_interests_keywords IS 'Comma-separated topics (e.g. backend, fintech). Used for lexical match in recommendations.';

-- 006_recommendation_column_comments.sql
COMMENT ON COLUMN students.program IS 'Major / program of study; combined with CV analysis field-of-study for lexical match against internship text.';
COMMENT ON COLUMN students.preferred_location IS 'Free-text location preference; soft-scored against internship location, title, description, requirements (not a hard filter).';
COMMENT ON COLUMN students.internship_type_preference IS 'ONSITE/ONLINE/MIXED/ANY; when not ANY, incompatible internship_type rows are excluded from recommendations.';
COMMENT ON COLUMN students.career_interests_keywords IS 'Comma-separated interests; substring hits in internship text add recommendation score.';

-- 007_student_recommendation_cache.sql
-- Cache personalized recommendation results per student to avoid recomputing AI ranking on every page load.
-- Safe to re-run.
CREATE TABLE IF NOT EXISTS student_recommendation_cache (
    student_id UUID PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE,
    cv_file_id UUID REFERENCES cv_files(id) ON DELETE SET NULL,
    cache_key TEXT NOT NULL,
    ranking_method VARCHAR(20) NOT NULL DEFAULT 'rules',
    items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ,
    ai_tokens_used INTEGER,
    ai_model TEXT,
    CONSTRAINT student_recommendation_cache_ranking_method_chk
        CHECK (ranking_method IN ('rules', 'openai'))
);

CREATE INDEX IF NOT EXISTS idx_student_recommendation_cache_expires_at
    ON student_recommendation_cache (expires_at);
CREATE INDEX IF NOT EXISTS idx_student_recommendation_cache_generated_at
    ON student_recommendation_cache (generated_at DESC);

COMMENT ON TABLE student_recommendation_cache IS 'Cached recommendation payload per student to reduce AI calls and speed up recommendation page loads.';
COMMENT ON COLUMN student_recommendation_cache.cache_key IS 'Deterministic hash of recommendation inputs (profile preferences, CV analysis timestamp, and open internships snapshot).';
COMMENT ON COLUMN student_recommendation_cache.items_json IS 'Cached ranked recommendation items returned by the API.';

-- 008_company_profile_fields.sql
ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS location TEXT,
  ADD COLUMN IF NOT EXISTS image TEXT;

-- 010_student_gpa_100_scale.sql
ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4));

-- 011_current_intern_messaging.sql
-- Add company_id to intern coordinators (link them to a company)
ALTER TABLE uni_coordinators ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies (id) ON DELETE SET NULL;

-- Add status to placements to track active vs completed
ALTER TABLE internship_placements ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'completed', 'terminated'));

-- Add progress notes
ALTER TABLE internship_placements ADD COLUMN IF NOT EXISTS progress_notes TEXT;

-- 012_attendance_assignments_pdf.sql
CREATE TABLE IF NOT EXISTS internship_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_id        UUID NOT NULL REFERENCES internship_placements (id) ON DELETE CASCADE,
    uploaded_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    uploaded_by_role    user_role NOT NULL,
    purpose             TEXT NOT NULL CHECK (purpose IN ('ATTENDANCE', 'ASSIGNMENT', 'SUBMISSION')),
    file_name           TEXT NOT NULL,
    mime_type           TEXT NOT NULL DEFAULT 'application/pdf',
    file_size_bytes     INTEGER,
    file_data           BYTEA NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS internship_documents_placement_id_idx ON internship_documents (placement_id);
CREATE INDEX IF NOT EXISTS internship_documents_uploaded_by_user_id_idx ON internship_documents (uploaded_by_user_id);

CREATE TABLE IF NOT EXISTS internship_attendance_records (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_id        UUID NOT NULL REFERENCES internship_placements (id) ON DELETE CASCADE,
    attendance_date     DATE NOT NULL DEFAULT CURRENT_DATE,
    status              TEXT NOT NULL CHECK (status IN ('PRESENT', 'LATE', 'ABSENT', 'EXCUSED')),
    notes               TEXT,
    recorded_by_user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    document_id         UUID REFERENCES internship_documents (id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS internship_attendance_records_placement_id_idx ON internship_attendance_records (placement_id);
CREATE INDEX IF NOT EXISTS internship_attendance_records_attendance_date_idx ON internship_attendance_records (attendance_date DESC);

CREATE TABLE IF NOT EXISTS internship_assignments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_id        UUID NOT NULL REFERENCES internship_placements (id) ON DELETE CASCADE,
    title               TEXT NOT NULL,
    details             TEXT,
    due_date            DATE,
    created_by_user_id  UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    document_id         UUID REFERENCES internship_documents (id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS internship_assignments_placement_id_idx ON internship_assignments (placement_id);
CREATE INDEX IF NOT EXISTS internship_assignments_due_date_idx ON internship_assignments (due_date);

CREATE TABLE IF NOT EXISTS internship_assignment_submissions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_id       UUID NOT NULL REFERENCES internship_assignments (id) ON DELETE CASCADE,
    student_id          UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    notes               TEXT,
    document_id         UUID REFERENCES internship_documents (id) ON DELETE SET NULL,
    submitted_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT internship_assignment_submission_unique UNIQUE (assignment_id, student_id)
);

CREATE INDEX IF NOT EXISTS internship_assignment_submissions_assignment_id_idx ON internship_assignment_submissions (assignment_id);
CREATE INDEX IF NOT EXISTS internship_assignment_submissions_student_id_idx ON internship_assignment_submissions (student_id);

-- 013_admin_role_and_coordinator_approval.sql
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

-- 014_account_access_controls_and_messages.sql
-- Account lock controls.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS account_locked BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS account_locked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS account_locked_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_lock_reason TEXT;

-- 016_users_profile_image.sql
-- Profile image for coordinator/admin accounts (and future shared use).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS profile_image TEXT;

-- 017_remove_messaging.sql
-- Remove all messaging features from existing databases:
-- direct messages, account-access messages, intern messages,
-- and the application company-message columns.
DROP TABLE IF EXISTS direct_messages CASCADE;
DROP TABLE IF EXISTS account_access_messages CASCADE;
DROP TABLE IF EXISTS intern_messages CASCADE;

ALTER TABLE applications DROP COLUMN IF EXISTS company_message;
ALTER TABLE applications DROP COLUMN IF EXISTS company_message_at;

-- 018_email_verification_otps.sql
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

-- 019_application_company_response.sql
-- Company notes to students when moving applications to interview, accepted, or rejected.
ALTER TABLE applications
  ADD COLUMN IF NOT EXISTS company_message TEXT,
  ADD COLUMN IF NOT EXISTS company_message_at TIMESTAMPTZ;

-- 020_assignment_submissions_closed.sql
ALTER TABLE internship_assignments
    ADD COLUMN IF NOT EXISTS submissions_closed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS internship_assignments_submissions_closed_at_idx
    ON internship_assignments (submissions_closed_at)
    WHERE submissions_closed_at IS NOT NULL;

-- 021_placement_completion_and_mark.sql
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

-- 022_internal_mail.sql
-- In-app internal mail (not external SMTP).
CREATE TABLE IF NOT EXISTS internal_messages (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_user_id      UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    recipient_user_id   UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    subject             TEXT NOT NULL,
    body                TEXT NOT NULL DEFAULT '',
    read_at             TIMESTAMPTZ,
    sender_starred      BOOLEAN NOT NULL DEFAULT FALSE,
    recipient_starred   BOOLEAN NOT NULL DEFAULT FALSE,
    sender_deleted_at   TIMESTAMPTZ,
    recipient_deleted_at TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT internal_messages_no_self CHECK (sender_user_id <> recipient_user_id)
);

CREATE INDEX IF NOT EXISTS internal_messages_recipient_idx
    ON internal_messages (recipient_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS internal_messages_sender_idx
    ON internal_messages (sender_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS internal_messages_unread_idx
    ON internal_messages (recipient_user_id)
    WHERE read_at IS NULL AND recipient_deleted_at IS NULL;

-- 023_notifications.sql
-- In-app notifications for status changes and platform actions.
CREATE TABLE IF NOT EXISTS notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    body        TEXT,
    payload     JSONB,
    read_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_created_idx
    ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
    ON notifications (user_id, read_at)
    WHERE read_at IS NULL;

-- 024_coordinator_student_recommendations.sql
-- Coordinator company recommendations and provisional student accounts.
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS profile_incomplete BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS coordinator_company_recommendations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id      UUID NOT NULL REFERENCES students (id) ON DELETE CASCADE,
    company_id      UUID NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    coordinator_id  UUID NOT NULL REFERENCES uni_coordinators (id) ON DELETE RESTRICT,
    cv_file_id      UUID REFERENCES cv_files (id) ON DELETE SET NULL,
    cover_letter    TEXT NOT NULL DEFAULT '',
    status          application_status NOT NULL DEFAULT 'PENDING',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT coordinator_recommendations_student_company_unique UNIQUE (student_id, company_id)
);

CREATE INDEX IF NOT EXISTS coordinator_recommendations_company_id_idx
    ON coordinator_company_recommendations (company_id);
CREATE INDEX IF NOT EXISTS coordinator_recommendations_student_id_idx
    ON coordinator_company_recommendations (student_id);
CREATE INDEX IF NOT EXISTS coordinator_recommendations_coordinator_id_idx
    ON coordinator_company_recommendations (coordinator_id);
CREATE INDEX IF NOT EXISTS coordinator_recommendations_status_idx
    ON coordinator_company_recommendations (status);

-- 025_coordinator_recommendation_company_response.sql
-- Company notes when updating coordinator recommendation status (interview / accept / reject).
ALTER TABLE coordinator_company_recommendations
  ADD COLUMN IF NOT EXISTS company_message TEXT,
  ADD COLUMN IF NOT EXISTS company_message_at TIMESTAMPTZ;

-- 026_placement_recommendation_source.sql
-- Support active internships created from coordinator company recommendations.
ALTER TABLE internship_placements
  ALTER COLUMN application_id DROP NOT NULL;

ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS recommendation_id UUID REFERENCES coordinator_company_recommendations (id) ON DELETE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS internship_placements_recommendation_id_key
  ON internship_placements (recommendation_id)
  WHERE recommendation_id IS NOT NULL;

ALTER TABLE internship_placements
  DROP CONSTRAINT IF EXISTS internship_placements_source_check;

ALTER TABLE internship_placements
  ADD CONSTRAINT internship_placements_source_check
  CHECK (
    (application_id IS NOT NULL AND recommendation_id IS NULL)
    OR (application_id IS NULL AND recommendation_id IS NOT NULL)
  );

-- Backfill placements for recommendations already marked accepted.
INSERT INTO internship_placements (recommendation_id)
SELECT r.id
FROM coordinator_company_recommendations r
WHERE r.status = 'ACCEPTED'
  AND NOT EXISTS (
    SELECT 1 FROM internship_placements ip WHERE ip.recommendation_id = r.id
  );

-- 028_ritaj_proof.sql
ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS ritaj_proof_document_id UUID REFERENCES internship_documents (id) ON DELETE SET NULL;

ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS ritaj_proof_submitted_at TIMESTAMPTZ;

ALTER TABLE internship_documents
  DROP CONSTRAINT IF EXISTS internship_documents_purpose_check;

ALTER TABLE internship_documents
  ADD CONSTRAINT internship_documents_purpose_check
  CHECK (purpose IN ('ATTENDANCE', 'ASSIGNMENT', 'SUBMISSION', 'RITAJ_PROOF'));

-- 029_internship_progress_reports.sql
ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS progress_report_1_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS progress_report_2_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS progress_report_3_submitted_at TIMESTAMPTZ;

-- 031_student_gpa_4_scale.sql
UPDATE students
SET gpa = ROUND((gpa / 100.0) * 4, 2)
WHERE gpa IS NOT NULL AND gpa > 4;

ALTER TABLE students DROP CONSTRAINT IF EXISTS students_gpa_range;
ALTER TABLE students
    ADD CONSTRAINT students_gpa_range CHECK (gpa IS NULL OR (gpa >= 0 AND gpa <= 4));
