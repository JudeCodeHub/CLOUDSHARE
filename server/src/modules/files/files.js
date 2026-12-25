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
