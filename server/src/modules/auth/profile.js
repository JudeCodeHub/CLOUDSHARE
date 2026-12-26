import { query } from "../../db/pool.js";
import { getThumbnailUrl } from "../../storage/s3.js";

export const getProfile = async (userId) => {
  const { rows } = await query(
    `SELECT id, name, email, storage_limit, created_at, avatar_key,
       password_hash IS NOT NULL AS has_password,
       (SELECT coalesce(sum(size), 0)::bigint FROM files
        WHERE owner_id = users.id) AS storage_used
     FROM users WHERE id = $1`,
    [userId],
  );
  const { avatar_key, ...profile } = rows[0];
  return {
    ...profile,
    avatar_url: avatar_key && (await getThumbnailUrl(avatar_key)),
  };
};
