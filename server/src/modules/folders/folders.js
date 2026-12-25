import { z } from "zod";
import { query } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";

export const FOLDER_COLUMNS = `id, name, parent_id, trashed_at IS NOT NULL AS is_trashed,
  trashed_at, created_at, updated_at`;

// A common table expression with the ids of folder $1 and all folders inside it
export const FOLDER_TREE = `
  WITH RECURSIVE tree AS (
    SELECT id FROM folders WHERE id = $1
    UNION
    SELECT f.id FROM folders f JOIN tree ON f.parent_id = tree.id
  )`;

// A folder id in a request. null, "null" and "" all mean My Drive.
export const folderRef = z.preprocess(
  (value) => (value === "null" || value === "" ? null : value),
  z.uuid("Invalid folder").nullable(),
);

// Throws unless the folder is My Drive, or the user's own and not in trash
export const checkFolder = async (db, userId, folderId) => {
  if (folderId === null) return;
  const { rowCount } = await db.query(
    `SELECT 1 FROM folders
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
    [folderId, userId],
  );
  if (rowCount === 0) throw notFound("Folder");
};

// parentId: undefined lists every folder, null only those in My Drive
export const listFolders = async (userId, { parentId, search, orderBy }) => {
  const { rows } = await query(
    `SELECT ${FOLDER_COLUMNS} FROM folders
     WHERE owner_id = $1 AND trashed_at IS NULL
       AND ($2 OR parent_id IS NOT DISTINCT FROM $3)
       AND strpos(lower(name), lower($4)) > 0
     ORDER BY ${orderBy}`,
    [userId, parentId === undefined, parentId ?? null, search],
  );
  return rows;
};

// The folders above a folder, from the top down
export const getAncestors = async (folderId) => {
  const { rows } = await query(
    `WITH RECURSIVE ancestors AS (
       SELECT id, name, parent_id, 0 AS level FROM folders WHERE id = $1
       UNION ALL
       SELECT f.id, f.name, f.parent_id, level + 1
       FROM folders f JOIN ancestors a ON f.id = a.parent_id
     )
     SELECT id, name FROM ancestors WHERE level > 0 ORDER BY level DESC`,
    [folderId],
  );
  return rows;
};
