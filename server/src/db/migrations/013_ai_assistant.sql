CREATE TABLE threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX threads_user_updated_idx ON threads (user_id, updated_at DESC);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES threads (id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  text TEXT NOT NULL DEFAULT '',
  -- The tools that were used for a reply
  parts JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'complete'
    CHECK (status IN ('streaming', 'complete', 'error')),
  -- Not now(), so a question and its reply from one transaction stay in order
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX messages_thread_created_idx ON messages (thread_id, created_at);
-- Only one reply at a time in a chat
CREATE UNIQUE INDEX messages_streaming_key ON messages (thread_id)
  WHERE status = 'streaming';

-- Pieces of an unfinished reply, so that a page reload can show it
CREATE TABLE message_deltas (
  message_id UUID NOT NULL REFERENCES messages (id) ON DELETE CASCADE,
  sequence INTEGER NOT NULL,
  chunk TEXT NOT NULL,
  PRIMARY KEY (message_id, sequence)
);

-- The chat that the panel opens with
CREATE TABLE current_threads (
  user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  thread_id UUID NOT NULL REFERENCES threads (id) ON DELETE CASCADE
);

CREATE INDEX current_threads_thread_id_idx ON current_threads (thread_id);
