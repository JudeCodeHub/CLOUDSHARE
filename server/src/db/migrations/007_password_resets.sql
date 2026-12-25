CREATE TABLE password_resets (
  -- One reset link per user: a new one replaces the old one
  user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  -- SHA-256 of the secret in the link
  token_hash BYTEA NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
