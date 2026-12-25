-- Links that let people without an account upload files into a folder
CREATE TABLE file_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  folder_id UUID NOT NULL REFERENCES folders (id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  message TEXT,
  expires_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ, -- NULL = open
  -- The most that all received files together may use
  max_total_size BIGINT NOT NULL DEFAULT 524288000, -- 500 MB
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX file_requests_owner_id_idx ON file_requests (owner_id);
CREATE INDEX file_requests_folder_id_idx ON file_requests (folder_id);

ALTER TABLE files
  -- Received files stay when their request is deleted
  ADD COLUMN request_id UUID REFERENCES file_requests (id) ON DELETE SET NULL,
  -- As typed by the sender, so not proof of who they are
  ADD COLUMN uploader_name TEXT;

CREATE INDEX files_request_id_idx ON files (request_id);
