import { query } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";
import { getThumbnailUrl } from "../../storage/s3.js";

export const FILE_COLUMNS = `id, name, original_name, mime_type, size, folder_id,
  uploader_name, trashed_at IS NOT NULL AS is_trashed, trashed_at, created_at,
  updated_at, thumbnail_key,
  EXISTS (SELECT 1 FROM file_jobs WHERE file_id = id AND kind = 'thumbnail')
    AS is_thumbnail_pending`;

// Turns a row with FILE_COLUMNS into what the browser gets
export const toFile = async ({ thumbnail_key, ...file }) => ({
  ...file,
  thumbnail_url: thumbnail_key && (await getThumbnailUrl(thumbnail_key)),
});

export const toFiles = (rows) => Promise.all(rows.map(toFile));

// folderId: undefined lists every file, null only those in My Drive
export const listFiles = async (
  userId,
  {
    folderId,
    search = "",
    mimeTypes = null,
    orderBy,
    limit = null,
    offset = 0,
  },
) => {
  const { rows } = await query(
    `SELECT ${FILE_COLUMNS} FROM files
     WHERE owner_id = $1 AND trashed_at IS NULL
       AND ($2 OR folder_id IS NOT DISTINCT FROM $3)
       AND strpos(lower(name), lower($4)) > 0
       AND ($5::text[] IS NULL OR mime_type LIKE ANY($5))
     ORDER BY ${orderBy} LIMIT $6 OFFSET $7`,
    [
      userId,
      folderId === undefined,
      folderId ?? null,
      search,
      mimeTypes,
      limit,
      offset,
    ],
  );
  return rows;
};

export const renameFile = async (userId, fileId, name) => {
  const { rows } = await query(
    `UPDATE files SET name = $3, updated_at = now()
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
     RETURNING ${FILE_COLUMNS}`,
    [fileId, userId, name],
  );
  if (rows.length === 0) throw notFound("File");
  return rows[0];
};

// How much more a user can store
export const getFreeSpace = async (db, userId) => {
  const { rows } = await db.query(
    `SELECT storage_limit - (SELECT coalesce(sum(size), 0)::bigint FROM files
                             WHERE owner_id = users.id) AS free
     FROM users WHERE id = $1`,
    [userId],
  );
  return rows[0].free;
};
