import { z } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";

export const FOLDER_COLUMNS = `id, name, icon, color, parent_id, trashed_at IS NOT NULL AS is_trashed,
  trashed_at, created_at, updated_at`;

const FOLDER_COLORS = [
  "violet",
  "indigo",
  "blue",
  "sky",
  "teal",
  "emerald",
  "green",
  "amber",
  "orange",
  "red",
  "rose",
  "pink",
  "fuchsia",
  "stone",
];

export const folderLook = {
  icon: z
    .string()
    .regex(/^[A-Z][A-Za-z0-9]{0,59}$/, "Invalid icon")
    .optional(),
  color: z.enum(FOLDER_COLORS, "Invalid color").optional(),
};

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

export const getFolder = async (userId, folderId) => {
  const { rows } = await query(
    `SELECT ${FOLDER_COLUMNS} FROM folders
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
    [folderId, userId],
  );
  if (rows.length === 0) throw notFound("Folder");
  return rows[0];
};

export const createFolder = (
  userId,
  name,
  parentId,
  { icon = "Folder", color = "green" } = {},
) =>
  withUserLock(userId, async (db) => {
    await checkFolder(db, userId, parentId);
    const { rows } = await db.query(
      `INSERT INTO folders (owner_id, parent_id, name, icon, color)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${FOLDER_COLUMNS}`,
      [userId, parentId, name, icon, color],
    );
    return rows[0];
  });

// Without an icon or color, the folder keeps the one it has
export const renameFolder = async (
  userId,
  folderId,
  name,
  { icon, color } = {},
) => {
  const { rows } = await query(
    `UPDATE folders SET name = $3, icon = coalesce($4, icon),
       color = coalesce($5, color), updated_at = now()
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
     RETURNING ${FOLDER_COLUMNS}`,
    [folderId, userId, name, icon, color],
  );
  if (rows.length === 0) throw notFound("Folder");
  return rows[0];
};

// parentId: undefined lists every folder, null only those in My Drive
export const listFolders = async (
  userId,
  { parentId, search = "", orderBy, limit = null, offset = 0 },
) => {
  const { rows } = await query(
    `SELECT ${FOLDER_COLUMNS},
       (SELECT count(*) FROM folders c
        WHERE c.parent_id = folders.id AND c.trashed_at IS NULL) +
       (SELECT count(*) FROM files
        WHERE folder_id = folders.id AND trashed_at IS NULL) AS item_count
     FROM folders
     WHERE owner_id = $1 AND trashed_at IS NULL
       AND ($2 OR parent_id IS NOT DISTINCT FROM $3)
       AND strpos(lower(name), lower($4)) > 0
     ORDER BY ${orderBy} LIMIT $5 OFFSET $6`,
    [userId, parentId === undefined, parentId ?? null, search, limit, offset],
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
