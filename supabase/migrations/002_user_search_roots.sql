CREATE TABLE IF NOT EXISTS central_user_search_roots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  root_path TEXT NOT NULL,
  label TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, root_path)
);

CREATE INDEX IF NOT EXISTS idx_central_user_search_roots_user_id
  ON central_user_search_roots(user_id);

ALTER TABLE central_user_search_roots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own search roots"
  ON central_user_search_roots FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
