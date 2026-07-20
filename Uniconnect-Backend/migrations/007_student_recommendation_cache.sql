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
