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
