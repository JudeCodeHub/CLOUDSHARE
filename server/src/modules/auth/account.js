import { env, features } from "../../config/env.js";
import { query, withUserLock } from "../../db/pool.js";
import { purgeInBackground } from "../../jobs/cleanup.js";
import { HttpError } from "../../lib/errors.js";
import { deleteCustomer } from "../billing/billing.js";
import { getLimits } from "../plans/plans.js";
import { REQUEST_STATUS } from "../requests/requests.js";
import { verifyPassword } from "./passwords.js";

// How much space each kind of file uses, and how much of it is in the trash
export const getStorageDetails = async (userId) => {
  const { rows } = await query(
    `SELECT CASE
         WHEN mime_type LIKE 'image/%' THEN 'images'
         WHEN mime_type LIKE 'video/%' THEN 'videos'
         WHEN mime_type LIKE 'text/%' OR mime_type ~
           '(pdf|msword|ms-excel|ms-powerpoint|officedocument|opendocument|rtf)'
           THEN 'documents'
         ELSE 'other'
       END AS kind,
       sum(size)::bigint AS size,
       count(*) AS file_count,
       coalesce(sum(size) FILTER (WHERE trashed_at IS NOT NULL), 0)::bigint
         AS trashed_size
     FROM files WHERE owner_id = $1 GROUP BY kind`,
    [userId],
  );
  const byKind = new Map(rows.map((row) => [row.kind, row]));
  return {
    kinds: ["images", "videos", "documents", "other"].map((kind) => ({
      kind,
      size: byKind.get(kind)?.size ?? 0,
      file_count: byKind.get(kind)?.file_count ?? 0,
    })),
    trashed_size: rows.reduce((sum, row) => sum + row.trashed_size, 0),
  };
};

// What counts towards the plan, apart from storage
export const getUsage = async (userId) => {
  const { rows } = await query(
    `SELECT
       coalesce((SELECT count FROM ai_requests
                 WHERE user_id = $1 AND day = current_date), 0)
         AS ai_requests_today,
       (SELECT count(*) FROM file_requests r JOIN folders d ON d.id = r.folder_id
        WHERE r.owner_id = $1 AND ${REQUEST_STATUS} = 'open') AS open_file_requests`,
    [userId],
  );
  const plan = await getLimits({ query }, userId);
  return {
    ...rows[0],
    limits: {
      // null without the assistant, and for no limit on file requests
      ai_requests: features.assistant ? plan.aiRequests : null,
      file_requests: Number.isFinite(plan.requests) ? plan.requests : null,
      file_size_mb: Math.min(plan.fileSizeMb, env.MAX_FILE_SIZE_MB),
    },
  };
};

// People without a password type their email instead
const checkOwner = async (user, { password, email }) => {
  if (user.password_hash) {
    if (!password) throw new HttpError(400, "Password is required");
    if (!(await verifyPassword(password, user.password_hash))) {
      throw new HttpError(400, "Password is incorrect");
    }
  } else if (email?.trim().toLowerCase() !== user.email.toLowerCase()) {
    throw new HttpError(400, "This is not the email of your account");
  }
};

// The database removes everything that belongs to the user, and queues their files
export const deleteAccount = async (userId, confirmation) => {
  await withUserLock(userId, async (db) => {
    const { rows } = await db.query(
      `SELECT email, password_hash, avatar_key, stripe_customer_id
       FROM users WHERE id = $1`,
      [userId],
    );
    await checkOwner(rows[0], confirmation);
    await deleteCustomer(rows[0].stripe_customer_id);
    await db.query(
      `INSERT INTO deleted_objects (s3_key)
       SELECT $1::text WHERE $1::text IS NOT NULL ON CONFLICT DO NOTHING`,
      [rows[0].avatar_key],
    );
    await db.query("DELETE FROM users WHERE id = $1", [userId]);
  });
  purgeInBackground();
};
