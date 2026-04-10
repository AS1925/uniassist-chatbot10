-- Migration to seed/update authoritative university data for UniAssist
-- 1. University info (library summary and links)
insert into public.university_info (key, value, category)
values
  ('library_established', '1997', 'library'),
  ('library_volumes', '98482', 'library'),
  ('library_journals', '124', 'library'),
  ('hostel_count', '3', 'hostel'),
  ('hostel_breakdown', '2 girls hostels, 1 boys hostel', 'hostel'),
  ('transport_page', 'https://www.periyaruniversity.ac.in/transport.php', 'transport')
on conflict (key) do update set value = excluded.value, category = excluded.category;

-- 2. Hostel info (2 girls hostels + 1 boys hostel)
-- First, delete existing duplicates (keep one of each type)
DELETE FROM public.hostel_info WHERE name IS NULL OR name = 'University Hostel';

-- Insert fresh hostel data with complete information
INSERT INTO public.hostel_info (name, monthly_rent, mess_charges, room_capacity, total_capacity, rating, total_reviews, location, amenities, rules, food_menu)
VALUES
  (
    'Girls Hostel - 1',
    '₹4,000',
    '₹3,000',
    '100',
    '120',
    4.2,
    88,
    'Campus - Near Central Library',
    '["Wi-Fi Access", "24x7 Electricity", "Study Rooms", "TV Room", "Common Kitchen"]'::jsonb,
    '["Respect quiet hours (10 PM onwards)", "No guests after 8 PM", "Maintain room cleanliness", "Follow mess timings"]'::text[],
    '{"Breakfast":"South Indian - Idli, Dosa, Vada","Lunch":"Rice with Sambar and Curry","Dinner":"Roti with Vegetables"}'::jsonb
  ),
  (
    'Girls Hostel - 2',
    '₹4,200',
    '₹3,100',
    '90',
    '100',
    4.1,
    76,
    'Campus - Research Scholar Block',
    '["Wi-Fi Access", "Gym Facilities", "Laundry Service", "Medical Room", "Recreation Center"]'::jsonb,
    '["Curfew at 9 PM", "Maintain cleanliness standards", "No outside food allowed", "Report maintenance issues"]'::text[],
    '{"Breakfast":"North Indian & South Indian options - Parotta, Poori","Lunch":"Veg and Non-Veg options","Dinner":"Dosa, Idli, Rice meals"}' ::jsonb
  ),
  (
    'Boys Hostel',
    '₹3,800',
    '₹2,900',
    '120',
    '130',
    4.0,
    92,
    'Campus - Sports Complex Adjacent',
    '["Wi-Fi Access", "Basketball Court", "Library Access", "Games Room", "Study Hall"]'::jsonb,
    '["No smoking or drinking in hostels", "Follow mess timings strictly", "No loud music after 9 PM", "Maintain discipline"]'::text[],
    '{"Breakfast":"Idli, Dosa, Pongal varieties","Lunch":"Rice with Sambar, Curd Rice options","Dinner":"Biryani, Fried Rice, Curries"}'::jsonb
  );

-- 4. Facilities for class infrastructure
delete from public.facilities where category = 'academic';
insert into public.facilities (name, category, description, capacity, features)
values
  ('Lecture Halls', 'academic', 'Modern lecture halls with projector and PA system', '150-300', '{"Projector","Sound system","AC"}'::text[]),
  ('Smart Classrooms', 'academic', 'Smart classrooms with internet-based teaching tools and interactive desks', '40-80', '{"Smartboard","Wi-Fi","Video conferencing"}'::text[]),
  ('Computer Labs', 'academic', 'Labs with latest systems and software for practical classes', '30-120', '{"High speed Wi-Fi","AC","Lab assistants"}'::text[]);

-- 5. Library Collections by Department  
delete from public.library_collections;
insert into public.library_collections (department, total_books, journals, e_books, theses, location)
values
  ('Arts & Sciences', 25000, 45, 8000, 150, 'Central Library - Wing A'),
  ('Engineering', 18000, 38, 5500, 120, 'Central Library - Wing B'),
  ('Commerce & Management', 15000, 32, 4200, 90, 'Central Library - Wing C'),
  ('Research & Reference', 12000, 20, 3000, 75, 'Central Library - Ground Floor'),
  ('Digital Archives', 8000, 18, 12000, 45, 'Digital Resource Center');

-- 6. Transport routes (example details synced with university transport page)
delete from public.bus_routes;
insert into public.bus_routes (route_number, route_name, stops)
values
  ('1', 'Salem City Loop', '{"Salem Junction","Anna Nagar","Periyar University"}'::text[]),
  ('2', 'Namakkal Express', '{"Namakkal","Tiruchengode","Periyar University"}'::text[]),
  ('3', 'Dharmapuri Service', '{"Dharmapuri","Pallipalayam","Periyar University"}'::text[]);
