-- The text of files, cut into passages that can be searched
CREATE TABLE file_passages (
  file_id UUID NOT NULL REFERENCES files (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  content TEXT NOT NULL,
  search TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', content)) STORED,
  PRIMARY KEY (file_id, position)
);

CREATE INDEX file_passages_search_idx ON file_passages USING gin (search);

-- Files that were uploaded before this feature
INSERT INTO file_jobs (file_id, kind)
SELECT id, 'text' FROM files
WHERE (mime_type LIKE 'text/%' OR mime_type IN ('application/json', 'application/pdf'))
  AND size <= 20971520;

-- How many questions each user asked per day
CREATE TABLE ai_usage (
  day DATE NOT NULL DEFAULT current_date,
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  questions INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (day, user_id)
);
