CREATE TABLE folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  parent_id UUID REFERENCES folders (id) ON DELETE CASCADE, -- NULL = My Drive
  name TEXT NOT NULL,
  -- NULL = not in trash. Items trashed together share the exact same time.
  trashed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX folders_owner_parent_idx ON folders (owner_id, parent_id);
CREATE INDEX folders_parent_id_idx ON folders (parent_id);

CREATE TABLE files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  folder_id UUID REFERENCES folders (id) ON DELETE CASCADE, -- NULL = My Drive
  name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size BIGINT NOT NULL CHECK (size >= 0),
  s3_key TEXT NOT NULL UNIQUE,
  trashed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX files_owner_folder_idx ON files (owner_id, folder_id);
CREATE INDEX files_folder_id_idx ON files (folder_id);

CREATE TABLE shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  -- Exactly one of these is set. UNIQUE allows one link per file or folder.
  file_id UUID UNIQUE REFERENCES files (id) ON DELETE CASCADE,
  folder_id UUID UNIQUE REFERENCES folders (id) ON DELETE CASCADE,
  permission TEXT NOT NULL CHECK (permission IN ('view', 'download')),
  expires_at TIMESTAMPTZ,
  access_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(file_id, folder_id) = 1)
);

CREATE INDEX shares_owner_id_idx ON shares (owner_id);
