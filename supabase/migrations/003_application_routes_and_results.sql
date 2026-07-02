CREATE TABLE IF NOT EXISTS central_application_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES central_applications(id) ON DELETE CASCADE,
  route_name TEXT NOT NULL,
  route_slug TEXT NOT NULL,
  source_route TEXT NOT NULL,
  source_method TEXT NOT NULL DEFAULT 'GET',
  required_inputs TEXT,
  expected_output TEXT,
  central_library_role TEXT NOT NULL DEFAULT 'ignore',
  proxy_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(application_id, route_slug)
);

CREATE TABLE IF NOT EXISTS central_application_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES central_applications(id) ON DELETE CASCADE,
  route_slug TEXT,
  external_id TEXT,
  title TEXT,
  url TEXT,
  source TEXT,
  summary TEXT,
  payload JSONB,
  collected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_central_app_routes_app_id
  ON central_application_routes(application_id);

CREATE INDEX IF NOT EXISTS idx_central_app_results_app_id
  ON central_application_results(application_id);

CREATE INDEX IF NOT EXISTS idx_central_app_results_collected
  ON central_application_results(application_id, collected_at DESC);

ALTER TABLE central_application_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE central_application_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users manage central_application_routes"
  ON central_application_routes FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users manage central_application_results"
  ON central_application_results FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anon can read central_application_routes"
  ON central_application_routes FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anon can read central_application_results"
  ON central_application_results FOR SELECT
  TO anon
  USING (true);

CREATE TRIGGER central_application_routes_updated_at
  BEFORE UPDATE ON central_application_routes
  FOR EACH ROW EXECUTE FUNCTION update_central_updated_at();
