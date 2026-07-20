-- Add 4 applicants to PixelWave Digital — Flutter Mobile Intern post
-- Requires platform_demo_rich.sql (or equivalent demo users/students/CVs).
-- Safe to re-run: ON CONFLICT DO NOTHING on application id.
--
-- PixelWave company : e3020002-0001-4000-8000-000000000001
-- Flutter Mobile Intern : e3020004-0001-4000-8000-000000000003

INSERT INTO applications (
    id,
    student_id,
    internship_id,
    cv_file_id,
    cover_letter,
    availability,
    status,
    applied_at,
    company_message,
    company_message_at
) VALUES
(
    'e3020006-0001-4000-8000-000000000025'::uuid,
    'e3030002-0001-4000-8000-000000000007'::uuid,
    'e3020004-0001-4000-8000-000000000003'::uuid,
    'e3020005-0001-4000-8000-000000000007'::uuid,
    'Built a Flutter course project with Firebase auth and would like production mobile experience.',
    'Immediately',
    'PENDING',
    now() - INTERVAL '3 days',
    NULL,
    NULL
),
(
    'e3020006-0001-4000-8000-000000000026'::uuid,
    'e3030002-0001-4000-8000-000000000008'::uuid,
    'e3020004-0001-4000-8000-000000000003'::uuid,
    'e3020005-0001-4000-8000-000000000008'::uuid,
    'Strong Dart fundamentals and interest in cross-platform UI patterns.',
    'July 2026',
    'ACCEPTED',
    now() - INTERVAL '10 days',
    'Welcome to PixelWave Digital. HR will send onboarding details for the mobile team.',
    now() - INTERVAL '2 days'
),
(
    'e3020006-0001-4000-8000-000000000027'::uuid,
    'e3030002-0001-4000-8000-000000000009'::uuid,
    'e3020004-0001-4000-8000-000000000003'::uuid,
    'e3020005-0001-4000-8000-000000000009'::uuid,
    'Portfolio includes Figma prototypes and a Flutter widget library from coursework.',
    'Immediately',
    'INTERVIEW_SCHEDULED',
    now() - INTERVAL '6 days',
    'Interview scheduled on ' || to_char(now() + INTERVAL '4 days', 'Mon DD, YYYY') || ' at 11:30 AM via Zoom.',
    now() - INTERVAL '1 day'
),
(
    'e3020006-0001-4000-8000-000000000028'::uuid,
    'e3030002-0001-4000-8000-000000000010'::uuid,
    'e3020004-0001-4000-8000-000000000003'::uuid,
    'e3020005-0001-4000-8000-000000000010'::uuid,
    'Eager to contribute to student-facing apps and learn mobile release workflows.',
    'August 2026',
    'PENDING',
    now() - INTERVAL '12 hours',
    NULL,
    NULL
)
ON CONFLICT (id) DO NOTHING;

-- Verify (optional):
-- SELECT u.display_name, a.status, i.title
-- FROM applications a
-- JOIN students s ON s.id = a.student_id
-- JOIN users u ON u.id = s.user_id
-- JOIN internships i ON i.id = a.internship_id
-- WHERE i.company_id = 'e3020002-0001-4000-8000-000000000001'::uuid
-- ORDER BY i.title, a.applied_at DESC;
