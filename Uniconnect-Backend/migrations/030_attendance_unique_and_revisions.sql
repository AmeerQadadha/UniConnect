-- Keep the newest attendance row per placement + date, remove duplicates.
DELETE FROM internship_attendance_records a
USING internship_attendance_records b
WHERE a.placement_id = b.placement_id
  AND a.attendance_date = b.attendance_date
  AND (
    a.created_at < b.created_at
    OR (a.created_at = b.created_at AND a.id < b.id)
  );

ALTER TABLE internship_attendance_records
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS internship_attendance_unique_per_day_idx
  ON internship_attendance_records (placement_id, attendance_date);

CREATE TABLE IF NOT EXISTS internship_attendance_record_revisions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attendance_record_id  UUID NOT NULL REFERENCES internship_attendance_records (id) ON DELETE CASCADE,
  previous_status       TEXT NOT NULL CHECK (previous_status IN ('PRESENT', 'LATE', 'ABSENT', 'EXCUSED')),
  previous_notes        TEXT,
  revised_by_user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  revised_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS internship_attendance_record_revisions_record_id_idx
  ON internship_attendance_record_revisions (attendance_record_id, revised_at DESC);
