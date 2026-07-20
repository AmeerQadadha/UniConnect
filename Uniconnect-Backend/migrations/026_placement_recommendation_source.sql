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
