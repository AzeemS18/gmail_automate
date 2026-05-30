-- Ensure candidate_id is nullable so we can insert without a profile
ALTER TABLE applications ALTER COLUMN candidate_id DROP NOT NULL;
