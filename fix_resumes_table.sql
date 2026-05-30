-- The error "Could not find the 'achievements' column" means your table is missing these columns.
-- Run this entire script in the Supabase SQL Editor.

ALTER TABLE resumes 
ADD COLUMN IF NOT EXISTS name text,
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS education jsonb,
ADD COLUMN IF NOT EXISTS experience jsonb,
ADD COLUMN IF NOT EXISTS skills jsonb,
ADD COLUMN IF NOT EXISTS certifications jsonb,
ADD COLUMN IF NOT EXISTS achievements jsonb,
ADD COLUMN IF NOT EXISTS ats_score numeric;
