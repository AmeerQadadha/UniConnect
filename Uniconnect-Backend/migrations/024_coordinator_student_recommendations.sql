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
