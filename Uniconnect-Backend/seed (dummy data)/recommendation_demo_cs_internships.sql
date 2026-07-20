-- CS / software engineering open internships + skills for recommendation testing.
-- Run after schema exists, e.g.:
--   psql "$DATABASE_URL" -f seed/recommendation_demo_cs_internships.sql
--
-- Uses a dedicated company UUID (separate from recommendation_demo_internships.sql).

BEGIN;

-- ---------------------------------------------------------------------------
-- Company
-- ---------------------------------------------------------------------------
INSERT INTO companies (id, name, description, industry, website)
VALUES (
    'f2222222-2222-4222-8222-222222222222'::uuid,
    'Birzeit Tech Partners (CS seed)',
    'Seed tech employer for CS student recommendation demos.',
    'Software & IT',
    'https://example.org/tech-seed'
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Skills (names aligned with typical CVs + OpenAI extraction)
-- ---------------------------------------------------------------------------
INSERT INTO skills (name, category) VALUES
    ('JavaScript', 'Technology'),
    ('TypeScript', 'Technology'),
    ('React', 'Technology'),
    ('Node.js', 'Technology'),
    ('SQL', 'Technology'),
    ('PostgreSQL', 'Technology'),
    ('MongoDB', 'Technology'),
    ('Docker', 'Technology'),
    ('Kubernetes', 'Technology'),
    ('Git', 'Technology'),
    ('Linux', 'Technology'),
    ('REST APIs', 'Technology'),
    ('GraphQL', 'Technology'),
    ('AWS', 'Technology'),
    ('Azure', 'Technology'),
    ('Java', 'Technology'),
    ('Spring Boot', 'Technology'),
    ('C++', 'Technology'),
    ('Machine Learning', 'Technology'),
    ('Deep Learning', 'Technology'),
    ('HTML', 'Technology'),
    ('CSS', 'Technology'),
    ('Agile', 'Technology'),
    ('Software Testing', 'Technology'),
    ('CI/CD', 'Technology'),
    ('Cybersecurity', 'Technology'),
    ('Mobile Development', 'Technology'),
    ('React Native', 'Technology'),
    ('Flutter', 'Technology'),
    ('Data Structures', 'Technology'),
    ('Algorithms', 'Technology')
ON CONFLICT (name) DO NOTHING;

-- Re-upsert Python / Data Analysis if missing (often on CS CVs)
INSERT INTO skills (name, category) VALUES
    ('Python', 'Technology'),
    ('Data Analysis', 'Technology')
ON CONFLICT (name) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Open internships
-- ---------------------------------------------------------------------------
INSERT INTO internships (
    id, company_id, university_id, title, description, requirements, location,
    internship_type, status, application_deadline
) VALUES
(
    'e1111111-1111-4111-8111-000000000001'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Full-Stack Web Development Intern',
    '**Field:** Software\n**Duration:** 4 months\nBuild features on React + Node services with code review.',
    'JavaScript, TypeScript, React, Node.js, REST APIs, Git, SQL',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '45 days')::date
),
(
    'e1111111-1111-4111-8111-000000000002'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Backend Engineering Intern — APIs & Data',
    '**Field:** Backend\n**Duration:** 6 months\nPostgreSQL, migrations, and internal APIs.',
    'Python, SQL, PostgreSQL, Docker, Linux, Git, REST APIs',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '60 days')::date
),
(
    'e1111111-1111-4111-8111-000000000003'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Frontend Intern (React)',
    '**Field:** Frontend\n**Duration:** 3 months\nShip UI components and improve accessibility.',
    'React, JavaScript, TypeScript, HTML, CSS, Git, Agile',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '30 days')::date
),
(
    'e1111111-1111-4111-8111-000000000004'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Machine Learning Engineering Intern',
    '**Field:** ML\n**Duration:** 5 months\nTrain and evaluate models on internal datasets.',
    'Python, Machine Learning, Data Analysis, SQL, Linux, Git',
    'Jerusalem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '50 days')::date
),
(
    'e1111111-1111-4111-8111-000000000005'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'DevOps / Platform Intern',
    '**Field:** Infrastructure\n**Duration:** 4 months\nPipelines, containers, and observability.',
    'Docker, Kubernetes, Linux, CI/CD, AWS, Git, Python',
    'Gaza City',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '40 days')::date
),
(
    'e1111111-1111-4111-8111-000000000006'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Java & Spring Boot Intern',
    '**Field:** Enterprise backend\n**Duration:** 6 months\nServices for campus systems integration.',
    'Java, Spring Boot, SQL, PostgreSQL, REST APIs, Git, Agile',
    'Hebron',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '55 days')::date
),
(
    'e1111111-1111-4111-8111-000000000007'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Mobile App Development Intern',
    '**Field:** Mobile\n**Duration:** 3 months\nCross-platform features and store releases.',
    'React Native, JavaScript, TypeScript, Git, REST APIs, Mobile Development',
    'Bethlehem',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),
(
    'e1111111-1111-4111-8111-000000000008'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Security Engineering Intern',
    '**Field:** Cybersecurity\n**Duration:** 4 months\nThreat modeling and secure code reviews.',
    'Cybersecurity, Linux, Python, Git, Networking basics, Software Testing',
    'Remote — MENA',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '42 days')::date
),
(
    'e1111111-1111-4111-8111-000000000009'::uuid,
    'f2222222-2222-4222-8222-222222222222'::uuid,
    NULL,
    'Systems / C++ Performance Intern',
    '**Field:** Systems\n**Duration:** 5 months\nProfiling and optimizing native components.',
    'C++, Linux, Algorithms, Data Structures, Git, SQL',
    'Haifa',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '48 days')::date
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- internship_skills
-- ---------------------------------------------------------------------------
INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000001'::uuid, id FROM skills WHERE name IN (
    'JavaScript', 'TypeScript', 'React', 'Node.js', 'REST APIs', 'Git', 'SQL'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000002'::uuid, id FROM skills WHERE name IN (
    'Python', 'SQL', 'PostgreSQL', 'Docker', 'Linux', 'Git', 'REST APIs'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000003'::uuid, id FROM skills WHERE name IN (
    'React', 'JavaScript', 'TypeScript', 'HTML', 'CSS', 'Git', 'Agile'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000004'::uuid, id FROM skills WHERE name IN (
    'Python', 'Machine Learning', 'Data Analysis', 'SQL', 'Linux', 'Git'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000005'::uuid, id FROM skills WHERE name IN (
    'Docker', 'Kubernetes', 'Linux', 'CI/CD', 'AWS', 'Git', 'Python'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000006'::uuid, id FROM skills WHERE name IN (
    'Java', 'Spring Boot', 'SQL', 'PostgreSQL', 'REST APIs', 'Git', 'Agile'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000007'::uuid, id FROM skills WHERE name IN (
    'React Native', 'JavaScript', 'TypeScript', 'Git', 'REST APIs', 'Mobile Development'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000008'::uuid, id FROM skills WHERE name IN (
    'Cybersecurity', 'Linux', 'Python', 'Git', 'Software Testing'
) ON CONFLICT DO NOTHING;

INSERT INTO internship_skills (internship_id, skill_id)
SELECT 'e1111111-1111-4111-8111-000000000009'::uuid, id FROM skills WHERE name IN (
    'C++', 'Linux', 'Algorithms', 'Data Structures', 'Git', 'SQL'
) ON CONFLICT DO NOTHING;

COMMIT;
