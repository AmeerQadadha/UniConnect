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
