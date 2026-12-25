ALTER TABLE shares
  ADD COLUMN password_hash TEXT,
  ADD COLUMN max_downloads INTEGER CHECK (max_downloads > 0), -- NULL = no limit
  ADD COLUMN download_count INTEGER NOT NULL DEFAULT 0,
  ADD CONSTRAINT shares_limit_needs_downloadable_file CHECK (
    max_downloads IS NULL OR (file_id IS NOT NULL AND permission = 'download')
  );
