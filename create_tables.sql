-- Create the applications table to match the requested JSON structure
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY,
    job_id UUID,
    candidate_id UUID,
    resume_url TEXT,
    status TEXT DEFAULT 'new',
    applied_at TIMESTAMPTZ,
    phone TEXT,
    linkedin_url TEXT,
    portfolio_url TEXT,
    application_data JSONB, -- Stores the detailed parsed resume data
    acknowledgment BOOLEAN DEFAULT FALSE,
    ats_score NUMERIC,
    ai_analysis JSONB
);

-- Create a system_settings table to store the last processed timestamp
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value TEXT
);

-- Insert initial value for last_processed_timestamp if not exists
-- (using a past date to ensure we pick up recent emails, or start fresh)
INSERT INTO system_settings (key, value)
VALUES ('last_processed_timestamp', '1970-01-01T00:00:00.000Z')
ON CONFLICT (key) DO NOTHING;
