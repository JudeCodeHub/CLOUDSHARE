import { query } from "../../db/pool.js";

export const getProfile = async (userId) => {
  const { rows } = await query(
    `SELECT id, name, email, storage_limit, created_at,
       password_hash IS NOT NULL AS has_password,
       (SELECT coalesce(sum(size), 0)::bigint FROM files
        WHERE owner_id = users.id) AS storage_used
     FROM users WHERE id = $1`,
    [userId],
  );
  return rows[0];
};
