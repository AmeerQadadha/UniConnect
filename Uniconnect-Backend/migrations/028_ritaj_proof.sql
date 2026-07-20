-- Ritaj submission proof per active internship placement (Birzeit workflow)

ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS ritaj_proof_document_id UUID REFERENCES internship_documents (id) ON DELETE SET NULL;

ALTER TABLE internship_placements
  ADD COLUMN IF NOT EXISTS ritaj_proof_submitted_at TIMESTAMPTZ;

ALTER TABLE internship_documents
  DROP CONSTRAINT IF EXISTS internship_documents_purpose_check;

ALTER TABLE internship_documents
  ADD CONSTRAINT internship_documents_purpose_check
  CHECK (purpose IN ('ATTENDANCE', 'ASSIGNMENT', 'SUBMISSION', 'RITAJ_PROOF'));
