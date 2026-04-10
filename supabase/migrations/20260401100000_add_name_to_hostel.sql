-- Add name column to hostel_info if it doesn't exist
ALTER TABLE public.hostel_info
ADD COLUMN IF NOT EXISTS name TEXT DEFAULT 'University Hostel';
