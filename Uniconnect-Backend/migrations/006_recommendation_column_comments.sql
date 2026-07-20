
COMMENT ON COLUMN students.program IS 'Major / program of study; combined with CV analysis field-of-study for lexical match against internship text.';
COMMENT ON COLUMN students.preferred_location IS 'Free-text location preference; soft-scored against internship location, title, description, requirements (not a hard filter).';
COMMENT ON COLUMN students.internship_type_preference IS 'ONSITE/ONLINE/MIXED/ANY; when not ANY, incompatible internship_type rows are excluded from recommendations.';
COMMENT ON COLUMN students.career_interests_keywords IS 'Comma-separated interests; substring hits in internship text add recommendation score.';
