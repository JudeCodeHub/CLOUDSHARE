ALTER TABLE sessions
  -- Names a session in the settings, because the token itself is secret
  ADD COLUMN id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  -- NULL for logins from before this feature
  ADD COLUMN user_agent TEXT;
