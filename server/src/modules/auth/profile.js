import { z } from "zod";
import { query } from "../../db/pool.js";
import { getThumbnailUrl } from "../../storage/s3.js";

export const personName = z
  .string("Name is required")
  .trim()
  .min(1, "Name is required")
  .max(100, "Name is too long");

export const getProfile = async (userId) => {
  const { rows } = await query(
    `SELECT id, name, email, plan, plan_period, plan_renews_at, plan_cancels,
       storage_limit, created_at, avatar_key,
       stripe_customer_id IS NOT NULL AS has_billing,
       password_hash IS NOT NULL AS has_password,
       google_id IS NOT NULL AS has_google,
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
