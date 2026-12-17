-- ================================================================
-- PLACEMENT CELL PORTAL: DEMO SEED DATA (SUPABASE)
-- Execute in Supabase SQL Editor after running schema.sql
-- ================================================================

-- 1. COMPANIES
INSERT INTO public.companies (id, name, industry, tier, description, verified)
VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Goldman Sachs', 'Investment Banking & FinTech', 'Tier 1 (Dream)', 'Global financial institution building high-throughput algorithmic trading platforms and distributed risk management systems.', TRUE),
  ('c1000000-0000-0000-0000-000000000002', 'Microsoft', 'Software & Cloud Computing', 'Tier 1 (Dream)', 'Multinational technology corporation powering Azure cloud, developer platforms, and enterprise AI ecosystems.', TRUE),
  ('c1000000-0000-0000-0000-000000000003', 'Google', 'Internet & Artificial Intelligence', 'Tier 1 (Dream)', 'Global leader in search, distributed systems, machine learning, and hyperscale cloud infrastructure.', TRUE),
  ('c1000000-0000-0000-0000-000000000004', 'Amazon', 'Cloud Infrastructure & E-Commerce', 'Tier 1 (Dream)', 'Pioneer in low-latency microservices, AWS cloud primitives, and automated supply-chain intelligence.', TRUE),
  ('c1000000-0000-0000-0000-000000000005', 'Adobe', 'Digital Media & Creative Cloud', 'Tier 1 (Dream)', 'World leader in creative software, document processing platforms, and high-performance digital experience engines.', TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. PLACEMENT DRIVES
INSERT INTO public.placement_drives (
  id, company_name, company_logo, company_tier, job_title, job_description,
  job_location, employment_type, ctc_lpa, stipend_monthly, application_deadline,
  drive_date, selection_rounds, eligible_branches, min_cgpa, max_backlogs,
  min_tenth_percentage, min_twelfth_percentage, allowed_graduation_years,
  required_skills, status, total_applicants, shortlisted_count, selected_count
) VALUES
  (
    'd1000000-0000-0000-0000-000000000001',
    'Goldman Sachs', 'GS', 'Tier 1 (Dream)',
    'Software Development Engineer (Campus Analyst)',
    'Goldman Sachs Engineers design and implement resilient low-latency trading engines, automated risk calculation grids, and cloud infrastructure. Strong grasp of Data Structures, Algorithms, and Object-Oriented Design required.',
    'Bengaluru / Hyderabad', 'Full-Time', 24.50, 85000,
    NOW() + INTERVAL '10 days', NOW() + INTERVAL '15 days',
    ARRAY['Online Assessment', 'Technical Round 1', 'Technical Round 2', 'HR Fitment'],
    ARRAY['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication Engineering'],
    7.50, 0, 70.00, 70.00, ARRAY[2026],
    ARRAY['Java', 'Python', 'C++', 'Data Structures', 'Algorithms', 'SQL'],
    'Applications Open', 142, 38, 8
  ),
  (
    'd1000000-0000-0000-0000-000000000002',
    'Microsoft Corporation', 'MS', 'Tier 1 (Dream)',
    'Software Engineer - Azure Core & Distributed Platforms',
    'Join Microsoft building resilient distributed systems, hyperscale virtualization fabrics, and cloud security frameworks powering Azure worldwide. Candidates should demonstrate mastery of system design and concurrency.',
    'Hyderabad / Noida / Bengaluru', 'FTE + Internship', 28.00, 100000,
    NOW() + INTERVAL '14 days', NOW() + INTERVAL '21 days',
    ARRAY['Codility Online Coding Round', 'Technical Interview 1', 'Technical Interview 2', 'AA Director Round'],
    ARRAY['Computer Science & Engineering', 'Information Technology'],
    8.00, 0, 75.00, 75.00, ARRAY[2026],
    ARRAY['C++', 'Java', 'Algorithms', 'Data Structures', 'Operating Systems', 'Networking'],
    'Applications Open', 189, 42, 12
  ),
  (
    'd1000000-0000-0000-0000-000000000003',
    'Texas Instruments', 'TI', 'Tier 1 (Dream)',
    'Embedded Software & Silicon Applications Engineer',
    'Work on next-generation automotive radar, industrial IoT microcontrollers, and ultra-low-power DSP architectures.',
    'Bengaluru', 'Full-Time', 21.00, 75000,
    NOW() + INTERVAL '12 days', NOW() + INTERVAL '18 days',
    ARRAY['Written Assessment', 'Technical Round 1', 'Technical Round 2', 'HR Interview'],
    ARRAY['Electronics & Communication Engineering', 'Electrical & Electronics Engineering'],
    7.00, 0, 65.00, 65.00, ARRAY[2026],
    ARRAY['C++', 'Embedded C', 'Microcontrollers', 'RTOS', 'Digital Electronics'],
    'Applications Open', 64, 18, 5
  ),
  (
    'd1000000-0000-0000-0000-000000000004',
    'Oracle Cloud Infrastructure', 'OCI', 'Tier 2 (Super Dream)',
    'Cloud Infrastructure Engineer',
    'Build OCI control planes, telemetry pipelines, and fleet orchestrators using modern Java and Go.',
    'Bengaluru / Hyderabad', 'Full-Time', 17.50, 60000,
    NOW() + INTERVAL '20 days', NOW() + INTERVAL '28 days',
    ARRAY['Online Coding & System Fundamentals', 'Technical Discussion 1', 'Technical Discussion 2', 'HR Interview'],
    ARRAY['Computer Science & Engineering', 'Information Technology', 'Electronics & Communication Engineering'],
    7.00, 1, 60.00, 60.00, ARRAY[2026],
    ARRAY['Java', 'SQL', 'Linux', 'Data Structures', 'Docker'],
    'Applications Open', 110, 25, 6
  )
ON CONFLICT (id) DO NOTHING;

-- 3. INTERNSHIP OPPORTUNITIES
INSERT INTO public.internship_opportunities (
  id, company_name, company_logo, role_title, duration, stipend_monthly,
  location, type, required_skills, eligibility_summary, application_deadline,
  description, openings, status, applied_count
) VALUES
  (
    'b1000000-0000-0000-0000-000000000001',
    'Cisco Systems', 'CSCO', 'Cloud Security & SD-WAN Engineering Intern',
    '6 Months (Jan 2026 - Jun 2026)', 65000.00, 'Bengaluru, India', 'Hybrid',
    ARRAY['Python', 'TCP/IP', 'Linux', 'Docker', 'Cybersecurity Basics'],
    'B.Tech CSE/IT/ECE, Min CGPA 7.50, No active backlogs',
    NOW() + INTERVAL '25 days',
    'Work with Cisco Talos and Umbrella threat intelligence teams to construct automated security telemetry scanners.',
    8, 'Open', 68
  ),
  (
    'b1000000-0000-0000-0000-000000000002',
    'Morgan Stanley', 'MS', 'Quantitative Technology & Data Engineering Intern',
    'Summer 2026 (10 Weeks)', 90000.00, 'Mumbai, India', 'On-site',
    ARRAY['Python', 'C++', 'Statistics', 'SQL', 'Pandas'],
    'All branches with strong mathematical & coding aptitude, Min CGPA 8.00',
    NOW() + INTERVAL '28 days',
    'Design automated backtesting infrastructure and low-latency market feeds for institutional equities.',
    5, 'Open', 94
  ),
  (
    'b1000000-0000-0000-0000-000000000003',
    'Siemens Healthineers', 'SH', 'Medical Software & Image Processing Intern',
    '6 Months', 45000.00, 'Bengaluru, India', 'On-site',
    ARRAY['C++', 'Computer Vision', 'Python', 'DICOM Standards'],
    'CSE, ECE, Biomedical Engineering with CGPA >= 7.00',
    NOW() + INTERVAL '30 days',
    'Assist research scientists in MRI and CT artifact reduction algorithms using Deep Neural Networks.',
    4, 'Open', 35
  )
ON CONFLICT (id) DO NOTHING;

-- 4. ALUMNI REFERRALS
INSERT INTO public.alumni_referrals (
  id, alumni_name, alumni_batch, alumni_current_role, company_name, company_logo,
  role_title, location, job_type, experience_required, skills,
  referral_deadline, referral_instructions, contact_email, openings, status
) VALUES
  (
    'a1000000-0000-0000-0000-000000000001',
    'Pooja Hegde', 'Class of 2022 (B.Tech CSE)', 'Software Engineer II at Microsoft',
    'Microsoft', 'MS', 'Software Engineer (New Grad - Distributed Systems)',
    'Bengaluru / Hyderabad', 'Full-Time', '2026 Batch Graduates',
    ARRAY['C#', 'C++', 'Java', 'Azure', 'Distributed Systems', 'Algorithms'],
    NOW() + INTERVAL '20 days',
    'Submit your updated 1-page PDF resume with GitHub link. Please highlight coursework in Operating Systems and Distributed Systems.',
    'pooja.hegde@alumni.university.edu', 3, 'Active'
  ),
  (
    'a1000000-0000-0000-0000-000000000002',
    'Nikhil Chawla', 'Class of 2021 (B.Tech IT)', 'Senior Backend Engineer at Stripe',
    'Stripe', 'ST', 'Software Engineer - Financial Infrastructure',
    'Bengaluru / Remote', 'Full-Time', '2026 Graduates or 0-1 year experience',
    ARRAY['Ruby', 'Go', 'Java', 'PostgreSQL', 'API Design', 'Distributed Systems'],
    NOW() + INTERVAL '25 days',
    'Ensure you have at least one significant backend project on your resume with clear API contracts and unit tests.',
    'n.chawla@alumni.university.edu', 2, 'Active'
  )
ON CONFLICT (id) DO NOTHING;

-- 5. MOCK DRIVES
INSERT INTO public.mock_drives (
  id, title, description, rounds, duration_minutes, total_marks,
  scheduled_at, status, registered_count, completed_count
) VALUES
  (
    'f1000000-0000-0000-0000-000000000001',
    'National Campus Placement Simulation 2026',
    'Standardized institutional mock recruitment drive mirroring Tier-1 investment bank and product enterprise test patterns.',
    ARRAY['General & Quantitative Aptitude (30m)', 'Data Structures & Algorithmic Coding (45m)', 'Core Technical & OOPs QA (15m)'],
    90, 100, NOW() + INTERVAL '5 days', 'Active', 420, 295
  ),
  (
    'f1000000-0000-0000-0000-000000000002',
    'Core Electronics & Embedded Systems Mock Drive',
    'Dedicated simulation for ECE/EE students covering digital electronics, C pointer mechanics, microcontrollers, and circuit analysis.',
    ARRAY['Hardware Fundamentals (40m)', 'Firmware Coding in C (30m)', 'Technical Viva (20m)'],
    90, 100, NOW() + INTERVAL '12 days', 'Upcoming', 165, 0
  )
ON CONFLICT (id) DO NOTHING;

-- 6. DEMO USERS, PROFILES & STUDENT PROFILE
INSERT INTO auth.users (id, email)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'aarav.sharma@university.edu.in'),
  ('00000000-0000-0000-0000-000000000002', 'dean.placements@university.edu.in'),
  ('00000000-0000-0000-0000-000000000003', 'sunita.d@university.edu.in'),
  ('00000000-0000-0000-0000-000000000004', 'v.malhotra@goldmansachs.com'),
  ('00000000-0000-0000-0000-000000000005', 'pooja.hegde@alumni.university.edu'),
  ('00000000-0000-0000-0000-000000000006', 'arvind.raman@university.edu.in')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, email, full_name, role, department)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'aarav.sharma@university.edu.in', 'Aarav Sharma', 'STUDENT', 'Computer Science & Engineering'),
  ('00000000-0000-0000-0000-000000000002', 'dean.placements@university.edu.in', 'Dr. Rajesh K. Varma', 'PLACEMENT_ADMIN', 'Training & Placement Cell'),
  ('00000000-0000-0000-0000-000000000003', 'sunita.d@university.edu.in', 'Prof. Sunita Deshmukh', 'PLACEMENT_OFFICER', 'Training & Placement Cell'),
  ('00000000-0000-0000-0000-000000000004', 'v.malhotra@goldmansachs.com', 'Vikram Malhotra', 'RECRUITER', 'University Talent Acquisition'),
  ('00000000-0000-0000-0000-000000000005', 'pooja.hegde@alumni.university.edu', 'Pooja Hegde', 'ALUMNI', 'Class of 2022 - Microsoft'),
  ('00000000-0000-0000-0000-000000000006', 'arvind.raman@university.edu.in', 'Prof. Arvind Raman', 'INTERNSHIP_COORDINATOR', 'Department of Industry Relations')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.student_profiles (
  id, user_id, university_id, phone, branch, degree, graduation_year,
  cgpa, tenth_percentage, twelfth_percentage, active_backlogs, history_of_backlogs,
  skills, profile_completion_percentage, placement_status
) VALUES
  (
    'e1000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    '2022BCS0142', '+91 98765 43210',
    'Computer Science & Engineering', 'B.Tech', 2026,
    8.65, 92.40, 89.20, 0, 0,
    ARRAY['Java', 'Python', 'Data Structures', 'Algorithms', 'React', 'Next.js', 'PostgreSQL', 'System Design', 'Git'],
    95, 'Not Placed'
  )
ON CONFLICT (id) DO NOTHING;

-- 7. INTERNSHIP NOC REQUESTS
INSERT INTO public.noc_requests (
  id, student_name, university_id, branch, company_name, duration, stipend, start_date, status, remarks
) VALUES
  ('91000000-0000-0000-0000-000000000101', 'Aarav Sharma', '2022CSB1042', 'Computer Science & Engineering', 'Microsoft India R&D', '6 Months (Jan - Jun 2026)', '₹1,25,000 / month', '2026-01-05', 'Pending Verification', NULL),
  ('91000000-0000-0000-0000-000000000102', 'Priya Nair', '2022ITB1088', 'Information Technology', 'Amazon Development Centre', '6 Months (Jan - Jun 2026)', '₹1,10,000 / month', '2026-01-10', 'Approved', 'Attendance and course credits cleared by Academic Dean.'),
  ('91000000-0000-0000-0000-000000000103', 'Rohan Varma', '2022ECB1015', 'Electronics & Communication', 'Qualcomm Wireless Systems', '6 Months (Jan - Jun 2026)', '₹75,000 / month', '2026-01-12', 'Pending Verification', NULL),
  ('91000000-0000-0000-0000-000000000104', 'Sneha Patel', '2022CSB1102', 'Computer Science & Engineering', 'Goldman Sachs Services', 'Summer 2026 (2 Months)', '₹1,00,000 / month', '2026-05-15', 'Approved', NULL)
ON CONFLICT (id) DO NOTHING;
