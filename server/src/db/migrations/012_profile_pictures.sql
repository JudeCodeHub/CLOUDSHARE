ALTER TABLE users
  ADD COLUMN avatar_key TEXT UNIQUE,
  -- Set when someone uploads or removes a picture, so Google's doesn't replace it
  ADD COLUMN has_chosen_avatar BOOLEAN NOT NULL DEFAULT false;
