-- icon is the name of a Lucide icon, color a name from the app's own list
ALTER TABLE folders
  ADD COLUMN icon TEXT NOT NULL DEFAULT 'Folder',
  ADD COLUMN color TEXT NOT NULL DEFAULT 'green';
