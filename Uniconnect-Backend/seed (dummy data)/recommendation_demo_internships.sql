-- Diverse open internships + skills for testing CV recommendations (non–CS-heavy mix).
-- Run from psql after schema exists, e.g.:
--   psql "$DATABASE_URL" -f seed/recommendation_demo_internships.sql
--
-- Uses one fixed company UUID. Safe to re-run: internships/skills use ON CONFLICT / NOT EXISTS guards where possible.

BEGIN;

-- ---------------------------------------------------------------------------
-- Company (single seed org)
-- ---------------------------------------------------------------------------
INSERT INTO companies (id, name, description, industry, website)
VALUES (
    'f1111111-1111-4111-8111-111111111111'::uuid,
    'Al-Quds Demo Employers',
    'Seed employer for internship recommendation demos.',
    'Mixed sectors',
    'https://example.org'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Skills (names must match what the CV extractor often outputs; diverse domains)
-- ---------------------------------------------------------------------------
INSERT INTO skills (name, category) VALUES
    ('Market Research', 'Business'),
    ('Content Writing', 'Marketing'),
    ('Social Media', 'Marketing'),
    ('SEO', 'Marketing'),
    ('AutoCAD', 'Engineering'),
    ('Structural Analysis', 'Engineering'),
    ('Site Supervision', 'Engineering'),
    ('Patient Care', 'Healthcare'),
    ('Clinical Documentation', 'Healthcare'),
    ('Event Planning', 'Hospitality'),
    ('Customer Service', 'Operations'),
    ('Financial Modeling', 'Finance'),
    ('Microsoft Excel', 'Finance'),
    ('Excel', 'Finance'),
    ('Accounting', 'Finance'),
    ('Adobe Illustrator', 'Design'),
    ('Branding', 'Design'),
    ('GIS', 'Environment'),
    ('Report Writing', 'General'),
    ('Inventory Management', 'Supply chain'),
    ('Procurement', 'Supply chain'),
    ('Python', 'Technology'),
    ('Data Analysis', 'Technology')
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Open internships (titles/descriptions are NOT all “software intern”)
-- ---------------------------------------------------------------------------
INSERT INTO internships (
    id, company_id, university_id, title, description, requirements, location,
    internship_type, status, application_deadline
) VALUES
(
    'd1111111-1111-4111-8111-000000000001'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Marketing & Communications Intern',
    '**Field:** Marketing\n**Duration:** 3 months\nSupport campaigns, social content, and light analytics.',
    'Content writing, social media, SEO, teamwork',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '60 days')::date
),
(
    'd1111111-1111-4111-8111-000000000002'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Civil Engineering Site Intern',
    '**Field:** Civil Engineering\n**Duration:** 6 months\nShadow engineers on site and assist with drawings.',
    'AutoCAD, structural analysis, site supervision, safety awareness',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '45 days')::date
),
(
    'd1111111-1111-4111-8111-000000000003'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Clinical Support Intern — Community Clinic',
    '**Field:** Healthcare\n**Duration:** 8 weeks\nAdministrative and patient-facing support under supervision.',
    'Patient care, clinical documentation, empathy, reliability',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'd1111111-1111-4111-8111-000000000004'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Events & Guest Experience Intern',
    '**Field:** Hospitality\n**Duration:** 4 months\nCoordinate small events and guest services.',
    'Event planning, customer service, communication, weekend availability',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '90 days')::date
),
(
    'd1111111-1111-4111-8111-000000000005'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Junior Finance & Reporting Intern',
    '**Field:** Finance\n**Duration:** 3 months\nAssist with models, spreadsheets, and month-end checks.',
    'Microsoft Excel, financial modeling, accounting, attention to detail',
    'Remote — MENA',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '50 days')::date
),
(
    'd1111111-1111-4111-8111-000000000006'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Graphic Design Studio Intern',
    '**Field:** Visual design\n**Duration:** 3 months\nSupport brand assets and social visuals.',
    'Adobe Illustrator, branding, typography, portfolio',
    'Gaza City',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '40 days')::date
),
(
    'd1111111-1111-4111-8111-000000000007'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Environmental Field Survey Intern',
    '**Field:** Environment\n**Duration:** 10 weeks\nField notes, GIS layers, and draft reports.',
    'GIS, data analysis, report writing, outdoor work',
    'Hebron area',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),
(
    'd1111111-1111-4111-8111-000000000008'::uuid,
    'f1111111-1111-4111-8111-111111111111'::uuid,
    NULL,
    'Supply Chain & Logistics Intern',
    '**Field:** Operations\n**Duration:** 5 months\nWarehouse rounds and vendor coordination.',
    'Inventory management, procurement, Excel, communication',
    'Haifa',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '55 days')::date
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Link skills → internships (drives recommendation overlap)
-- ---------------------------------------------------------------------------
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000001'::uuid, id FROM skills WHERE name IN (
    'Market Research', 'Content Writing', 'Social Media', 'SEO'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000002'::uuid, id FROM skills WHERE name IN (
    'AutoCAD', 'Structural Analysis', 'Site Supervision', 'Report Writing'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000003'::uuid, id FROM skills WHERE name IN (
    'Patient Care', 'Clinical Documentation', 'Customer Service'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000004'::uuid, id FROM skills WHERE name IN (
    'Event Planning', 'Customer Service', 'Content Writing'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000005'::uuid, id FROM skills WHERE name IN (
    'Microsoft Excel', 'Excel', 'Financial Modeling', 'Accounting', 'Data Analysis'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000006'::uuid, id FROM skills WHERE name IN (
    'Adobe Illustrator', 'Branding', 'Social Media'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000007'::uuid, id FROM skills WHERE name IN (
    'GIS', 'Data Analysis', 'Report Writing', 'Python'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'd1111111-1111-4111-8111-000000000008'::uuid, id FROM skills WHERE name IN (
    'Inventory Management', 'Procurement', 'Microsoft Excel', 'Excel', 'Customer Service'
) ON CONFLICT DO NOTHING;

COMMIT;
