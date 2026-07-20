-- Rich platform demo data for UniConnect admin / local testing.
--
-- Prerequisites: DB.sql only (schema + 4 Palestinian universities).
-- Does NOT require demo_users_bulk.sql — includes its own student accounts.
--
-- Adds:
--   • 2 university coordinators (APPROVED)
--   • 1 internship coordinator (PixelWave Digital)
--   • 4 companies + company login accounts
--   • 12 open internship posts (3 per company)
--   • 20 demo student accounts + CV records
--   • 24 applications (mixed statuses across posts & applicants)
--
-- All new logins use password: M125689@m
-- bcrypt (12 rounds): $2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim
--
-- Safe to re-run: ON CONFLICT DO NOTHING on fixed UUIDs.
--
-- pgAdmin: if you see "current transaction is aborted", run ROLLBACK; first
-- (this file also starts with ROLLBACK for that reason). Each section commits
-- on its own — a failure in one block won't abort the rest.

ROLLBACK;

-- ---------------------------------------------------------------------------
-- University coordinators (2)
-- ---------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, display_name, role, approval_status, approved_at)
VALUES
    ('e3010001-0001-4000-8000-000000000001'::uuid, 'uni.coord.birzeit@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Lina Khoury', 'UNIVERSITY_COORDINATOR', 'APPROVED', now()),
    ('e3010001-0001-4000-8000-000000000002'::uuid, 'uni.coord.najah@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Fadi Natsheh', 'UNIVERSITY_COORDINATOR', 'APPROVED', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO uni_coordinators (id, user_id, university_id, department)
VALUES
    ('e3010002-0001-4000-8000-000000000001'::uuid, 'e3010001-0001-4000-8000-000000000001'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'Career Services — Birzeit'),
    ('e3010002-0001-4000-8000-000000000002'::uuid, 'e3010001-0001-4000-8000-000000000002'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'Internship Office — An-Najah')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Companies (4) + company accounts
-- ---------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, display_name, role, approval_status, approved_at)
VALUES
    ('e3020001-0001-4000-8000-000000000001'::uuid, 'hr.pixelwave@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Rania Sbitany', 'COMPANY', 'APPROVED', now()),
    ('e3020001-0001-4000-8000-000000000002'::uuid, 'hr.northstar@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Yousef Hamdan', 'COMPANY', 'APPROVED', now()),
    ('e3020001-0001-4000-8000-000000000003'::uuid, 'hr.riverbank@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Maya Anton', 'COMPANY', 'APPROVED', now()),
    ('e3020001-0001-4000-8000-000000000004'::uuid, 'hr.summitlabs@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Karim Zughayer', 'COMPANY', 'APPROVED', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO companies (id, name, description, industry, website)
VALUES
    ('e3020002-0001-4000-8000-000000000001'::uuid, 'PixelWave Digital', 'Mobile apps, product design, and cloud backends for regional startups.', 'Technology', 'https://pixelwave.demo.uniconnect.ps'),
    ('e3020002-0001-4000-8000-000000000002'::uuid, 'NorthStar Fintech', 'Payments, risk dashboards, and SME lending products.', 'Finance', 'https://northstar.demo.uniconnect.ps'),
    ('e3020002-0001-4000-8000-000000000003'::uuid, 'Riverbank Health', 'Community clinics and telehealth coordination.', 'Healthcare', 'https://riverbank.demo.uniconnect.ps'),
    ('e3020002-0001-4000-8000-000000000004'::uuid, 'Summit Build Group', 'Commercial construction and site engineering.', 'Construction', 'https://summit.demo.uniconnect.ps')
ON CONFLICT (id) DO NOTHING;

INSERT INTO company_users (id, user_id, company_id, role_in_company)
VALUES
    ('e3020003-0001-4000-8000-000000000001'::uuid, 'e3020001-0001-4000-8000-000000000001'::uuid, 'e3020002-0001-4000-8000-000000000001'::uuid, 'admin'),
    ('e3020003-0001-4000-8000-000000000002'::uuid, 'e3020001-0001-4000-8000-000000000002'::uuid, 'e3020002-0001-4000-8000-000000000002'::uuid, 'admin'),
    ('e3020003-0001-4000-8000-000000000003'::uuid, 'e3020001-0001-4000-8000-000000000003'::uuid, 'e3020002-0001-4000-8000-000000000003'::uuid, 'admin'),
    ('e3020003-0001-4000-8000-000000000004'::uuid, 'e3020001-0001-4000-8000-000000000004'::uuid, 'e3020002-0001-4000-8000-000000000004'::uuid, 'admin')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Internship coordinator (PixelWave Digital)
-- ---------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, display_name, role, approval_status, approved_at)
VALUES
    ('e3040001-0001-4000-8000-000000000001'::uuid, 'intern.coord.pixelwave@demo.uniconnect.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Yara Banna', 'INTERNSHIP_COORDINATOR', 'APPROVED', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO uni_coordinators (id, user_id, university_id, department, company_id)
VALUES
    ('e3040002-0001-4000-8000-000000000001'::uuid, 'e3040001-0001-4000-8000-000000000001'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'Intern Programs — PixelWave Digital', 'e3020002-0001-4000-8000-000000000001'::uuid)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Internship posts (12 open — 3 per company)
-- ---------------------------------------------------------------------------
INSERT INTO internships (
    id, company_id, university_id, title, description, requirements, location,
    internship_type, status, application_deadline
) VALUES
-- PixelWave Digital
(
    'e3020004-0001-4000-8000-000000000001'::uuid,
    'e3020002-0001-4000-8000-000000000001'::uuid,
    'a0000000-0000-4000-8000-000000000001'::uuid,
    'Frontend Developer Intern',
    '**Field:** Computer Science\n**Duration:** 3 months\nBuild React dashboards and internal tools.',
    'React, TypeScript, CSS, teamwork',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '45 days')::date
),
(
    'e3020004-0001-4000-8000-000000000002'::uuid,
    'e3020002-0001-4000-8000-000000000001'::uuid,
    'a0000000-0000-4000-8000-000000000001'::uuid,
    'Backend API Intern',
    '**Field:** Software Engineering\n**Duration:** 4 months\nNode.js services and PostgreSQL.',
    'Node.js, REST APIs, SQL, Git',
    'Ramallah',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '60 days')::date
),
(
    'e3020004-0001-4000-8000-000000000003'::uuid,
    'e3020002-0001-4000-8000-000000000001'::uuid,
    'a0000000-0000-4000-8000-000000000002'::uuid,
    'Flutter Mobile Intern',
    '**Field:** Mobile Development\n**Duration:** 3 months\nCross-platform student-facing apps.',
    'Flutter, Dart, mobile UI, debugging',
    'Remote',
    'ONLINE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '50 days')::date
),
-- NorthStar Fintech
(
    'e3020004-0001-4000-8000-000000000004'::uuid,
    'e3020002-0001-4000-8000-000000000002'::uuid,
    'a0000000-0000-4000-8000-000000000002'::uuid,
    'Data Analyst Intern',
    '**Field:** Finance\n**Duration:** 3 months\nReporting pipelines and Excel models.',
    'Excel, SQL, data analysis, attention to detail',
    'Nablus',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '40 days')::date
),
(
    'e3020004-0001-4000-8000-000000000005'::uuid,
    'e3020002-0001-4000-8000-000000000002'::uuid,
    'a0000000-0000-4000-8000-000000000003'::uuid,
    'Risk Operations Intern',
    '**Field:** Banking\n**Duration:** 6 months\nKYC reviews and compliance checks.',
    'Accounting, communication, documentation',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '70 days')::date
),
(
    'e3020004-0001-4000-8000-000000000006'::uuid,
    'e3020002-0001-4000-8000-000000000002'::uuid,
    'a0000000-0000-4000-8000-000000000001'::uuid,
    'Product Design Intern',
    '**Field:** Design\n**Duration:** 3 months\nFintech onboarding flows.',
    'Figma, UX research, prototyping',
    'Ramallah',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '55 days')::date
),
-- Riverbank Health
(
    'e3020004-0001-4000-8000-000000000007'::uuid,
    'e3020002-0001-4000-8000-000000000003'::uuid,
    'a0000000-0000-4000-8000-000000000003'::uuid,
    'Clinical Admin Intern',
    '**Field:** Public Health\n**Duration:** 8 weeks\nPatient scheduling and records.',
    'Patient care, organization, Arabic & English',
    'Jerusalem',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '35 days')::date
),
(
    'e3020004-0001-4000-8000-000000000008'::uuid,
    'e3020002-0001-4000-8000-000000000003'::uuid,
    'a0000000-0000-4000-8000-000000000004'::uuid,
    'Community Outreach Intern',
    '**Field:** Healthcare\n**Duration:** 4 months\nAwareness campaigns and surveys.',
    'Communication, report writing, empathy',
    'Hebron',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '48 days')::date
),
(
    'e3020004-0001-4000-8000-000000000009'::uuid,
    'e3020002-0001-4000-8000-000000000003'::uuid,
    'a0000000-0000-4000-8000-000000000002'::uuid,
    'Health IT Support Intern',
    '**Field:** Information Systems\n**Duration:** 3 months\nClinic software and helpdesk.',
    'Troubleshooting, ticketing systems, teamwork',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '42 days')::date
),
-- Summit Build Group
(
    'e3020004-0001-4000-8000-000000000010'::uuid,
    'e3020002-0001-4000-8000-000000000004'::uuid,
    'a0000000-0000-4000-8000-000000000004'::uuid,
    'Site Engineering Intern',
    '**Field:** Civil Engineering\n**Duration:** 6 months\nSite visits and AutoCAD updates.',
    'AutoCAD, site supervision, safety awareness',
    'Hebron',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '65 days')::date
),
(
    'e3020004-0001-4000-8000-000000000011'::uuid,
    'e3020002-0001-4000-8000-000000000004'::uuid,
    'a0000000-0000-4000-8000-000000000001'::uuid,
    'Quantity Surveying Intern',
    '**Field:** Construction Management\n**Duration:** 4 months\nCost tracking and vendor quotes.',
    'Excel, procurement, negotiation',
    'Birzeit area',
    'MIXED'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '52 days')::date
),
(
    'e3020004-0001-4000-8000-000000000012'::uuid,
    'e3020002-0001-4000-8000-000000000004'::uuid,
    'a0000000-0000-4000-8000-000000000002'::uuid,
    'Safety & Compliance Intern',
    '**Field:** Occupational Safety\n**Duration:** 3 months\nInspection checklists and training logs.',
    'Documentation, attention to detail, communication',
    'Nablus',
    'ONSITE'::internship_type,
    'open',
    (CURRENT_DATE + INTERVAL '38 days')::date
)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Demo students (20) — users + student profiles for applications
-- ---------------------------------------------------------------------------
INSERT INTO users (id, email, password_hash, display_name, role, approval_status, approved_at)
VALUES
    ('e3030001-0001-4000-8000-000000000001'::uuid, 'demo.student01@birzeit.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Sara Qasem', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000002'::uuid, 'demo.student02@najah.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Omar Mansour', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000003'::uuid, 'demo.student03@alquds.edu', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Layla Darwish', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000004'::uuid, 'demo.student04@hebron.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Ahmad Awad', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000005'::uuid, 'demo.student05@birzeit.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Nour Barakat', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000006'::uuid, 'demo.student06@najah.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Yousef Sabbah', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000007'::uuid, 'demo.student07@alquds.edu', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Hana Zayed', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000008'::uuid, 'demo.student08@hebron.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Rami Haddad', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000009'::uuid, 'demo.student09@birzeit.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Maya Masri', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000010'::uuid, 'demo.student10@najah.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Khaled Tamimi', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000011'::uuid, 'demo.student11@alquds.edu', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Dina Shawa', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000012'::uuid, 'demo.student12@hebron.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Tariq Khatib', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000013'::uuid, 'demo.student13@birzeit.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Lina Jaber', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000014'::uuid, 'demo.student14@najah.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Fadi Salem', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000015'::uuid, 'demo.student15@alquds.edu', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Rana Faraj', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000016'::uuid, 'demo.student16@hebron.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Samir Najjar', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000017'::uuid, 'demo.student17@birzeit.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Amal Hussein', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000018'::uuid, 'demo.student18@najah.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Hassan Odeh', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000019'::uuid, 'demo.student19@alquds.edu', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Reem Rimawi', 'STUDENT', 'APPROVED', now()),
    ('e3030001-0001-4000-8000-000000000020'::uuid, 'demo.student20@hebron.edu.ps', '$2b$12$eTfSbTBeo1StfkvnZbVikuUnx5kddzQuaS4wgCSbg8AJkNwW2riim', 'Bassel Qudsi', 'STUDENT', 'APPROVED', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO students (id, user_id, university_id, student_university_id, program, graduation_year, gpa, study_year)
VALUES
    ('e3030002-0001-4000-8000-000000000001'::uuid, 'e3030001-0001-4000-8000-000000000001'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'PDEMO-2021-0001', 'Nursing', 2026, 72.10, 2),
    ('e3030002-0001-4000-8000-000000000002'::uuid, 'e3030001-0001-4000-8000-000000000002'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'PDEMO-2022-0002', 'Pharmacy', 2027, 79.20, 3),
    ('e3030002-0001-4000-8000-000000000003'::uuid, 'e3030001-0001-4000-8000-000000000003'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid, 'PDEMO-2023-0003', 'Law', 2028, 86.30, 4),
    ('e3030002-0001-4000-8000-000000000004'::uuid, 'e3030001-0001-4000-8000-000000000004'::uuid, 'a0000000-0000-4000-8000-000000000004'::uuid, 'PDEMO-2024-0004', 'English Literature', 2025, 93.40, 5),
    ('e3030002-0001-4000-8000-000000000005'::uuid, 'e3030001-0001-4000-8000-000000000005'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'PDEMO-2025-0005', 'Computer Science', 2026, 88.50, 3),
    ('e3030002-0001-4000-8000-000000000006'::uuid, 'e3030001-0001-4000-8000-000000000006'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'PDEMO-2020-0006', 'Software Engineering', 2027, 91.20, 4),
    ('e3030002-0001-4000-8000-000000000007'::uuid, 'e3030001-0001-4000-8000-000000000007'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid, 'PDEMO-2021-0007', 'Information Systems', 2028, 83.70, 3),
    ('e3030002-0001-4000-8000-000000000008'::uuid, 'e3030001-0001-4000-8000-000000000008'::uuid, 'a0000000-0000-4000-8000-000000000004'::uuid, 'PDEMO-2022-0008', 'Civil Engineering', 2025, 90.80, 4),
    ('e3030002-0001-4000-8000-000000000009'::uuid, 'e3030001-0001-4000-8000-000000000009'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'PDEMO-2023-0009', 'Graphic Design', 2026, 87.90, 2),
    ('e3030002-0001-4000-8000-000000000010'::uuid, 'e3030001-0001-4000-8000-000000000010'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'PDEMO-2024-0010', 'Business Administration', 2027, 76.00, 3),
    ('e3030002-0001-4000-8000-000000000011'::uuid, 'e3030001-0001-4000-8000-000000000011'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid, 'PDEMO-2025-0011', 'Public Health', 2028, 84.10, 4),
    ('e3030002-0001-4000-8000-000000000012'::uuid, 'e3030001-0001-4000-8000-000000000012'::uuid, 'a0000000-0000-4000-8000-000000000004'::uuid, 'PDEMO-2020-0012', 'Accounting', 2025, 92.20, 3),
    ('e3030002-0001-4000-8000-000000000013'::uuid, 'e3030001-0001-4000-8000-000000000013'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'PDEMO-2021-0013', 'Computer Science', 2026, 94.30, 4),
    ('e3030002-0001-4000-8000-000000000014'::uuid, 'e3030001-0001-4000-8000-000000000014'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'PDEMO-2022-0014', 'Software Engineering', 2027, 89.40, 5),
    ('e3030002-0001-4000-8000-000000000015'::uuid, 'e3030001-0001-4000-8000-000000000015'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid, 'PDEMO-2023-0015', 'Information Systems', 2028, 81.50, 2),
    ('e3030002-0001-4000-8000-000000000016'::uuid, 'e3030001-0001-4000-8000-000000000016'::uuid, 'a0000000-0000-4000-8000-000000000004'::uuid, 'PDEMO-2024-0016', 'Finance', 2025, 78.60, 3),
    ('e3030002-0001-4000-8000-000000000017'::uuid, 'e3030001-0001-4000-8000-000000000017'::uuid, 'a0000000-0000-4000-8000-000000000001'::uuid, 'PDEMO-2025-0017', 'Economics', 2026, 85.70, 4),
    ('e3030002-0001-4000-8000-000000000018'::uuid, 'e3030001-0001-4000-8000-000000000018'::uuid, 'a0000000-0000-4000-8000-000000000002'::uuid, 'PDEMO-2020-0018', 'Civil Engineering', 2027, 88.80, 5),
    ('e3030002-0001-4000-8000-000000000019'::uuid, 'e3030001-0001-4000-8000-000000000019'::uuid, 'a0000000-0000-4000-8000-000000000003'::uuid, 'PDEMO-2021-0019', 'Electrical Engineering', 2028, 82.90, 4),
    ('e3030002-0001-4000-8000-000000000020'::uuid, 'e3030001-0001-4000-8000-000000000020'::uuid, 'a0000000-0000-4000-8000-000000000004'::uuid, 'PDEMO-2022-0020', 'Mechanical Engineering', 2025, 79.00, 3)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- CV files (each student's own primary CV — required for applications)
-- ---------------------------------------------------------------------------
INSERT INTO cv_files (id, student_id, storage_key, file_name, mime_type, file_size_bytes, is_primary)
VALUES
    ('e3020005-0001-4000-8000-000000000001'::uuid, 'e3030002-0001-4000-8000-000000000001'::uuid, 'seed/cv/demo_student001.pdf', 'sara_qasem_cv.pdf', 'application/pdf', 245000, true),
    ('e3020005-0001-4000-8000-000000000002'::uuid, 'e3030002-0001-4000-8000-000000000002'::uuid, 'seed/cv/demo_student002.pdf', 'omar_mansour_cv.pdf', 'application/pdf', 238000, true),
    ('e3020005-0001-4000-8000-000000000003'::uuid, 'e3030002-0001-4000-8000-000000000003'::uuid, 'seed/cv/demo_student003.pdf', 'layla_darwish_cv.pdf', 'application/pdf', 251000, true),
    ('e3020005-0001-4000-8000-000000000004'::uuid, 'e3030002-0001-4000-8000-000000000004'::uuid, 'seed/cv/demo_student004.pdf', 'ahmad_awad_cv.pdf', 'application/pdf', 229000, true),
    ('e3020005-0001-4000-8000-000000000005'::uuid, 'e3030002-0001-4000-8000-000000000005'::uuid, 'seed/cv/demo_student005.pdf', 'nour_barakat_cv.pdf', 'application/pdf', 242000, true),
    ('e3020005-0001-4000-8000-000000000006'::uuid, 'e3030002-0001-4000-8000-000000000006'::uuid, 'seed/cv/demo_student006.pdf', 'yousef_sabbah_cv.pdf', 'application/pdf', 236000, true),
    ('e3020005-0001-4000-8000-000000000007'::uuid, 'e3030002-0001-4000-8000-000000000007'::uuid, 'seed/cv/demo_student007.pdf', 'hana_zayed_cv.pdf', 'application/pdf', 248000, true),
    ('e3020005-0001-4000-8000-000000000008'::uuid, 'e3030002-0001-4000-8000-000000000008'::uuid, 'seed/cv/demo_student008.pdf', 'rami_haddad_cv.pdf', 'application/pdf', 233000, true),
    ('e3020005-0001-4000-8000-000000000009'::uuid, 'e3030002-0001-4000-8000-000000000009'::uuid, 'seed/cv/demo_student009.pdf', 'maya_masri_cv.pdf', 'application/pdf', 255000, true),
    ('e3020005-0001-4000-8000-000000000010'::uuid, 'e3030002-0001-4000-8000-000000000010'::uuid, 'seed/cv/demo_student010.pdf', 'khaled_tamimi_cv.pdf', 'application/pdf', 241000, true),
    ('e3020005-0001-4000-8000-000000000011'::uuid, 'e3030002-0001-4000-8000-000000000011'::uuid, 'seed/cv/demo_student011.pdf', 'dina_shawa_cv.pdf', 'application/pdf', 227000, true),
    ('e3020005-0001-4000-8000-000000000012'::uuid, 'e3030002-0001-4000-8000-000000000012'::uuid, 'seed/cv/demo_student012.pdf', 'tariq_khatib_cv.pdf', 'application/pdf', 239000, true),
    ('e3020005-0001-4000-8000-000000000013'::uuid, 'e3030002-0001-4000-8000-000000000013'::uuid, 'seed/cv/demo_student013.pdf', 'lina_jaber_cv.pdf', 'application/pdf', 246000, true),
    ('e3020005-0001-4000-8000-000000000014'::uuid, 'e3030002-0001-4000-8000-000000000014'::uuid, 'seed/cv/demo_student014.pdf', 'fadi_salem_cv.pdf', 'application/pdf', 234000, true),
    ('e3020005-0001-4000-8000-000000000015'::uuid, 'e3030002-0001-4000-8000-000000000015'::uuid, 'seed/cv/demo_student015.pdf', 'rana_faraj_cv.pdf', 'application/pdf', 250000, true),
    ('e3020005-0001-4000-8000-000000000016'::uuid, 'e3030002-0001-4000-8000-000000000016'::uuid, 'seed/cv/demo_student016.pdf', 'samir_najjar_cv.pdf', 'application/pdf', 231000, true),
    ('e3020005-0001-4000-8000-000000000017'::uuid, 'e3030002-0001-4000-8000-000000000017'::uuid, 'seed/cv/demo_student017.pdf', 'amal_hussein_cv.pdf', 'application/pdf', 244000, true),
    ('e3020005-0001-4000-8000-000000000018'::uuid, 'e3030002-0001-4000-8000-000000000018'::uuid, 'seed/cv/demo_student018.pdf', 'hassan_odeh_cv.pdf', 'application/pdf', 237000, true),
    ('e3020005-0001-4000-8000-000000000019'::uuid, 'e3030002-0001-4000-8000-000000000019'::uuid, 'seed/cv/demo_student019.pdf', 'reem_rimawi_cv.pdf', 'application/pdf', 252000, true),
    ('e3020005-0001-4000-8000-000000000020'::uuid, 'e3030002-0001-4000-8000-000000000020'::uuid, 'seed/cv/demo_student020.pdf', 'bassel_qudsi_cv.pdf', 'application/pdf', 228000, true)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Applications (24) — mixed statuses, multiple applicants per post
-- ---------------------------------------------------------------------------
INSERT INTO applications (
    id, student_id, internship_id, cv_file_id, cover_letter, availability, status, applied_at,
    company_message, company_message_at
) VALUES
-- PixelWave posts
('e3020006-0001-4000-8000-000000000001'::uuid, 'e3030002-0001-4000-8000-000000000013'::uuid, 'e3020004-0001-4000-8000-000000000001'::uuid, 'e3020005-0001-4000-8000-000000000013'::uuid, 'I have built React dashboards in coursework and want production experience.', 'Immediately', 'PENDING', now() - INTERVAL '2 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000002'::uuid, 'e3030002-0001-4000-8000-000000000014'::uuid, 'e3020004-0001-4000-8000-000000000001'::uuid, 'e3020005-0001-4000-8000-000000000014'::uuid, 'Strong interest in frontend performance and accessibility.', 'June 2026', 'INTERVIEW_SCHEDULED', now() - INTERVAL '5 days', 'Interview scheduled on ' || to_char(now() + INTERVAL '3 days', 'Mon DD, YYYY') || ' at 10:00 AM. Zoom link will be sent by mail.', now() - INTERVAL '1 day'),
('e3020006-0001-4000-8000-000000000003'::uuid, 'e3030002-0001-4000-8000-000000000003'::uuid, 'e3020004-0001-4000-8000-000000000002'::uuid, 'e3020005-0001-4000-8000-000000000003'::uuid, 'Backend intern with PostgreSQL lab experience.', 'Immediately', 'PENDING', now() - INTERVAL '1 day', NULL, NULL),
('e3020006-0001-4000-8000-000000000004'::uuid, 'e3030002-0001-4000-8000-000000000004'::uuid, 'e3020004-0001-4000-8000-000000000002'::uuid, 'e3020005-0001-4000-8000-000000000004'::uuid, 'Interested in API design and deployment pipelines.', 'July 2026', 'REJECTED', now() - INTERVAL '8 days', 'Thank you for applying. We moved forward with candidates closer to graduation.', now() - INTERVAL '3 days'),
('e3020006-0001-4000-8000-000000000005'::uuid, 'e3030002-0001-4000-8000-000000000005'::uuid, 'e3020004-0001-4000-8000-000000000003'::uuid, 'e3020005-0001-4000-8000-000000000005'::uuid, 'Flutter portfolio includes two published class projects.', 'Immediately', 'PENDING', now() - INTERVAL '4 hours', NULL, NULL),
('e3020006-0001-4000-8000-000000000006'::uuid, 'e3030002-0001-4000-8000-000000000006'::uuid, 'e3020004-0001-4000-8000-000000000003'::uuid, 'e3020005-0001-4000-8000-000000000006'::uuid, 'Mobile UX is my focus this summer.', 'August 2026', 'WITHDRAWN', now() - INTERVAL '6 days', NULL, NULL),
-- NorthStar posts
('e3020006-0001-4000-8000-000000000007'::uuid, 'e3030002-0001-4000-8000-000000000016'::uuid, 'e3020004-0001-4000-8000-000000000004'::uuid, 'e3020005-0001-4000-8000-000000000016'::uuid, 'Excel modeling and SQL coursework completed.', 'Immediately', 'PENDING', now() - INTERVAL '3 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000008'::uuid, 'e3030002-0001-4000-8000-000000000017'::uuid, 'e3020004-0001-4000-8000-000000000004'::uuid, 'e3020005-0001-4000-8000-000000000017'::uuid, 'Seeking exposure to fintech reporting tools.', 'September 2026', 'ACCEPTED', now() - INTERVAL '12 days', 'Welcome to NorthStar. HR will send onboarding details.', now() - INTERVAL '2 days'),
('e3020006-0001-4000-8000-000000000009'::uuid, 'e3030002-0001-4000-8000-000000000018'::uuid, 'e3020004-0001-4000-8000-000000000005'::uuid, 'e3020005-0001-4000-8000-000000000018'::uuid, 'Detail-oriented accounting student ready for operations work.', 'Immediately', 'INTERVIEW_SCHEDULED', now() - INTERVAL '7 days', 'Interview scheduled on ' || to_char(now() + INTERVAL '5 days', 'Mon DD, YYYY') || ' at 2:30 PM at our Jerusalem office.', now() - INTERVAL '2 days'),
('e3020006-0001-4000-8000-000000000010'::uuid, 'e3030002-0001-4000-8000-000000000009'::uuid, 'e3020004-0001-4000-8000-000000000006'::uuid, 'e3020005-0001-4000-8000-000000000009'::uuid, 'Design portfolio attached in CV; interested in onboarding flows.', 'Immediately', 'PENDING', now() - INTERVAL '2 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000011'::uuid, 'e3030002-0001-4000-8000-000000000010'::uuid, 'e3020004-0001-4000-8000-000000000006'::uuid, 'e3020005-0001-4000-8000-000000000010'::uuid, 'Would love to shadow product managers this term.', 'October 2026', 'PENDING', now() - INTERVAL '1 day', NULL, NULL),
-- Riverbank posts
('e3020006-0001-4000-8000-000000000012'::uuid, 'e3030002-0001-4000-8000-000000000001'::uuid, 'e3020004-0001-4000-8000-000000000007'::uuid, 'e3020005-0001-4000-8000-000000000001'::uuid, 'Nursing student with clinic volunteer hours.', 'Immediately', 'PENDING', now() - INTERVAL '5 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000013'::uuid, 'e3030002-0001-4000-8000-000000000002'::uuid, 'e3020004-0001-4000-8000-000000000007'::uuid, 'e3020005-0001-4000-8000-000000000002'::uuid, 'Comfortable with patient-facing admin tasks.', 'July 2026', 'INTERVIEW_SCHEDULED', now() - INTERVAL '9 days', 'Phone interview scheduled. Expect a call between 11:00–12:00.', now() - INTERVAL '4 days'),
('e3020006-0001-4000-8000-000000000014'::uuid, 'e3030002-0001-4000-8000-000000000003'::uuid, 'e3020004-0001-4000-8000-000000000008'::uuid, 'e3020005-0001-4000-8000-000000000003'::uuid, 'Community outreach experience from university clubs.', 'Immediately', 'PENDING', now() - INTERVAL '3 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000015'::uuid, 'e3030002-0001-4000-8000-000000000004'::uuid, 'e3020004-0001-4000-8000-000000000008'::uuid, 'e3020005-0001-4000-8000-000000000004'::uuid, 'Strong writing skills for health awareness materials.', 'August 2026', 'REJECTED', now() - INTERVAL '10 days', 'Position filled for this cycle.', now() - INTERVAL '5 days'),
('e3020006-0001-4000-8000-000000000016'::uuid, 'e3030002-0001-4000-8000-000000000015'::uuid, 'e3020004-0001-4000-8000-000000000009'::uuid, 'e3020005-0001-4000-8000-000000000015'::uuid, 'IT support experience from campus helpdesk.', 'Immediately', 'PENDING', now() - INTERVAL '6 hours', NULL, NULL),
('e3020006-0001-4000-8000-000000000017'::uuid, 'e3030002-0001-4000-8000-000000000007'::uuid, 'e3020004-0001-4000-8000-000000000009'::uuid, 'e3020005-0001-4000-8000-000000000007'::uuid, 'Information systems major eager to learn clinic software.', 'September 2026', 'PENDING', now() - INTERVAL '4 days', NULL, NULL),
-- Summit Build posts
('e3020006-0001-4000-8000-000000000018'::uuid, 'e3030002-0001-4000-8000-000000000018'::uuid, 'e3020004-0001-4000-8000-000000000010'::uuid, 'e3020005-0001-4000-8000-000000000018'::uuid, 'Civil engineering student with AutoCAD certification.', 'Immediately', 'PENDING', now() - INTERVAL '2 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000019'::uuid, 'e3030002-0001-4000-8000-000000000020'::uuid, 'e3020004-0001-4000-8000-000000000010'::uuid, 'e3020005-0001-4000-8000-000000000020'::uuid, 'Interested in structural site work and safety protocols.', 'June 2026', 'ACCEPTED', now() - INTERVAL '14 days', 'Offer confirmed. Site supervisor will contact you.', now() - INTERVAL '3 days'),
('e3020006-0001-4000-8000-000000000020'::uuid, 'e3030002-0001-4000-8000-000000000011'::uuid, 'e3020004-0001-4000-8000-000000000011'::uuid, 'e3020005-0001-4000-8000-000000000011'::uuid, 'Graphic design skills useful for presentation materials.', 'Immediately', 'PENDING', now() - INTERVAL '1 day', NULL, NULL),
('e3020006-0001-4000-8000-000000000021'::uuid, 'e3030002-0001-4000-8000-000000000012'::uuid, 'e3020004-0001-4000-8000-000000000011'::uuid, 'e3020005-0001-4000-8000-000000000012'::uuid, 'Public health background and Excel for cost tracking.', 'July 2026', 'PENDING', now() - INTERVAL '3 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000022'::uuid, 'e3030002-0001-4000-8000-000000000008'::uuid, 'e3020004-0001-4000-8000-000000000012'::uuid, 'e3020005-0001-4000-8000-000000000008'::uuid, 'Safety training completed in engineering lab.', 'Immediately', 'INTERVIEW_SCHEDULED', now() - INTERVAL '6 days', 'Interview scheduled on ' || to_char(now() + INTERVAL '2 days', 'Mon DD, YYYY') || ' at 9:00 AM.', now() - INTERVAL '1 day'),
('e3020006-0001-4000-8000-000000000023'::uuid, 'e3030002-0001-4000-8000-000000000019'::uuid, 'e3020004-0001-4000-8000-000000000012'::uuid, 'e3020005-0001-4000-8000-000000000019'::uuid, 'Electrical engineering student focused on compliance docs.', 'August 2026', 'WITHDRAWN', now() - INTERVAL '11 days', NULL, NULL),
('e3020006-0001-4000-8000-000000000024'::uuid, 'e3030002-0001-4000-8000-000000000020'::uuid, 'e3020004-0001-4000-8000-000000000012'::uuid, 'e3020005-0001-4000-8000-000000000020'::uuid, 'Mechanical engineering intern seeking field safety exposure.', 'Immediately', 'PENDING', now() - INTERVAL '8 hours', NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Quick reference (password for all: M125689@m)
-- ---------------------------------------------------------------------------
-- University coordinators:
--   uni.coord.birzeit@demo.uniconnect.ps  — Birzeit University
--   uni.coord.najah@demo.uniconnect.ps    — An-Najah National University
--
-- Companies:
--   hr.pixelwave@demo.uniconnect.ps   — PixelWave Digital (3 posts)
--   hr.northstar@demo.uniconnect.ps   — NorthStar Fintech (3 posts)
--   hr.riverbank@demo.uniconnect.ps   — Riverbank Health (3 posts)
--   hr.summitlabs@demo.uniconnect.ps  — Summit Build Group (3 posts)
--
-- Demo students (password M125689@m): demo.student01@birzeit.edu.ps … demo.student20@hebron.edu.ps
-- Intern coordinator: intern.coord.pixelwave@demo.uniconnect.ps — PixelWave Digital
