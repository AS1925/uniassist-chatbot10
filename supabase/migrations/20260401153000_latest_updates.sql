-- Migration to seed/update authoritative university data for UniAssist

-- Disable old news
UPDATE public.news_feed SET is_active = false;

-- Insert new news
INSERT INTO public.news_feed (title, category, description, news_date, is_active)
VALUES 
('DUIC & ODL FEB 2026 EXAMINATION - TIME TABLE & HALL TICKET LINK', 'Exam', 'Timetable and Hall Ticket Link released for DUIC & ODL FEB 2026 Examination.', CURRENT_DATE, true),
('Periyar University Result 2025', 'Result', 'Periyar University examination results are now available online.', CURRENT_DATE, true),
('ODL AUGUST- 2025 Examinations – Result', 'Result', 'Results published for ODL AUGUST-2025 Examinations.', CURRENT_DATE, true),
('ODL (CDOE) Online Revaluation Application', 'Application', 'Online Revaluation Application for AUGUST-2025 Examinations is now open.', CURRENT_DATE, true),
('DUIC ONLINE REVALUATION APPLICATION', 'Application', 'Online Revaluation Application for JULY-2025 Examinations is now open.', CURRENT_DATE, true);

-- Add fees PDF link to university_info
INSERT INTO public.university_info (key, value, category)
VALUES ('latest_fee_structure', 'https://www.periyaruniversity.ac.in/Documents/2024/CDC/fees.pdf', 'academic')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, category = EXCLUDED.category;

-- Update Computer Science HOD
UPDATE public.internship_areas 
SET hod_name = 'Dr. C. Chandrasekaran' 
WHERE department = 'Computer Science';
