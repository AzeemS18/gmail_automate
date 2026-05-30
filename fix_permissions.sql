-- Enable RLS but add policies for public/anon access (for automation)
-- Alternatively, you can disable RLS if this is a private project:
-- ALTER TABLE applications DISABLE ROW LEVEL SECURITY;

-- 1. Policies for 'applications' table
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all access for anon" 
ON applications FOR ALL 
USING (true) 
WITH CHECK (true);

-- 2. Policies for 'system_settings' table
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Enable all access for anon" 
ON system_settings FOR ALL 
USING (true) 
WITH CHECK (true);

-- 3. Fix Storage Permissions (if needed)
-- This grants access to the 'resumes' bucket
-- Note: You might need to adjust this in the Storage UI if SQL doesn't work for Storage policies directly in your setup.
-- (Storage policies are usually strictly RLS on 'storage.objects')
