-- storage_limit is set together with the plan
ALTER TABLE users
  ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'
    CHECK (plan IN ('free', 'standard', 'pro'));

-- Counted apart from the chats, so deleting one gives nothing back
CREATE TABLE ai_requests (
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day DATE NOT NULL DEFAULT current_date,
  count INT NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, day)
);
