-- Slow work on uploaded files, done in the background after the upload
CREATE TABLE file_jobs (
  file_id UUID NOT NULL REFERENCES files (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('thumbnail', 'text')),
  attempts INTEGER NOT NULL DEFAULT 0,
  -- Moved forward when a worker starts, so a crashed job becomes due again
  run_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (file_id, kind)
);

CREATE INDEX file_jobs_kind_run_at_idx ON file_jobs (kind, run_at);

ALTER TABLE files ADD COLUMN thumbnail_key TEXT UNIQUE;

-- Images that were uploaded before this feature
INSERT INTO file_jobs (file_id, kind)
SELECT id, 'thumbnail' FROM files
WHERE mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif')
  AND size <= 31457280;

-- A deleted file now takes its thumbnail with it
CREATE OR REPLACE FUNCTION queue_deleted_object() RETURNS trigger AS $$
BEGIN
  INSERT INTO deleted_objects (s3_key)
  SELECT key FROM unnest(ARRAY[OLD.s3_key, OLD.thumbnail_key]) AS key
  WHERE key IS NOT NULL
  ON CONFLICT DO NOTHING;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;
