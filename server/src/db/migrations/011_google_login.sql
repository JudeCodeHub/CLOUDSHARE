-- People who sign up with Google have no password until they set one
ALTER TABLE users
  ALTER COLUMN password_hash DROP NOT NULL,
  -- Google's own id for the person, because their email can change
  ADD COLUMN google_id TEXT UNIQUE;
