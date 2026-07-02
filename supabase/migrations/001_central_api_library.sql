-- Central API Library schema
-- Tables use central_ prefix to avoid conflicts when sharing a Supabase project.

CREATE TABLE IF NOT EXISTS central_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_name TEXT NOT NULL,
  description TEXT,
  root_directory_path TEXT NOT NULL,
  local_base_url TEXT,
  technology_stack TEXT,
  status TEXT DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS central_application_markdown_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES central_applications(id) ON DELETE CASCADE,
  application_name TEXT NOT NULL,
  markdown_file_name TEXT DEFAULT 'centralapilibrary.md',
  markdown_file_path TEXT,
  markdown_content TEXT,
  last_synced_at TIMESTAMPTZ,
  sync_status TEXT DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(application_id)
);

CREATE TABLE IF NOT EXISTS central_application_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES central_applications(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL,
  sync_status TEXT NOT NULL,
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_central_app_markdown_app_id
  ON central_application_markdown_files(application_id);

CREATE INDEX IF NOT EXISTS idx_central_sync_logs_app_id
  ON central_application_sync_logs(application_id);

ALTER TABLE central_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE central_application_markdown_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE central_application_sync_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can manage central_applications"
  ON central_applications FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can manage central_application_markdown_files"
  ON central_application_markdown_files FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can manage central_application_sync_logs"
  ON central_application_sync_logs FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anon can read central_applications for AI instructions"
  ON central_applications FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anon can read central_application_markdown_files for AI instructions"
  ON central_application_markdown_files FOR SELECT
  TO anon
  USING (true);

CREATE OR REPLACE FUNCTION update_central_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER central_applications_updated_at
  BEFORE UPDATE ON central_applications
  FOR EACH ROW EXECUTE FUNCTION update_central_updated_at();

CREATE TRIGGER central_application_markdown_files_updated_at
  BEFORE UPDATE ON central_application_markdown_files
  FOR EACH ROW EXECUTE FUNCTION update_central_updated_at();
