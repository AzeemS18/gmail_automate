-- Run this matching SQL in your Supabase SQL Editor to update the table

ALTER TABLE resumes 
ADD COLUMN IF NOT EXISTS name text,
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS education jsonb,
ADD COLUMN IF NOT EXISTS experience jsonb,
ADD COLUMN IF NOT EXISTS skills jsonb,
ADD COLUMN IF NOT EXISTS certifications jsonb,
ADD COLUMN IF NOT EXISTS achievements jsonb,
ADD COLUMN IF NOT EXISTS ats_score numeric;
