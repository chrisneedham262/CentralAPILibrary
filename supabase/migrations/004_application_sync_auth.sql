ALTER TABLE central_applications
  ADD COLUMN IF NOT EXISTS sync_auth_email TEXT,
  ADD COLUMN IF NOT EXISTS sync_auth_password TEXT,
  ADD COLUMN IF NOT EXISTS sync_bearer_token TEXT;
