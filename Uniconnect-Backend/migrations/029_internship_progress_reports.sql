-- Coordinator-tracked progress reports (Report 1–3) for active placements.

ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS progress_report_1_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS progress_report_2_submitted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS progress_report_3_submitted_at TIMESTAMPTZ;
