import { query } from "../db/pool.js";
import { deleteObjects } from "../storage/s3.js";

const BATCH_SIZE = 1000; // The most S3 accepts in one request
const INTERVAL_MS = 60 * 60 * 1000;

const purgeDeletedObjects = async () => {
  while (true) {
    const { rows } = await query(
      "SELECT s3_key FROM deleted_objects ORDER BY queued_at LIMIT $1",
      [BATCH_SIZE],
    );
    if (rows.length === 0) return;

    const removed = await deleteObjects(rows.map((row) => row.s3_key));
    await query("DELETE FROM deleted_objects WHERE s3_key = ANY($1)", [
      removed,
    ]);
    // Leave failures, and anything after them, for the next run
    if (removed.length < rows.length) return;
  }
};

// For use after a request: anything that fails stays queued for the hourly run
export const purgeInBackground = () => {
  purgeDeletedObjects().catch((error) =>
    console.error("Storage cleanup failed:", error),
  );
};

export const queueObjectDeletion = async (keys) => {
  if (keys.length === 0) return;
  await query(
    `INSERT INTO deleted_objects (s3_key) SELECT unnest($1::text[])
     ON CONFLICT DO NOTHING`,
    [keys],
  );
  purgeInBackground();
};

const deleteExpired = async () => {
  await query("DELETE FROM sessions WHERE expires_at <= now()");
  await query("DELETE FROM password_resets WHERE expires_at <= now()");
};

const runCleanup = async () => {
  try {
    await deleteExpired();
    await purgeDeletedObjects();
  } catch (error) {
    console.error("Cleanup failed:", error);
  }
};

export const startCleanupJob = () => {
  runCleanup();
  return setInterval(runCleanup, INTERVAL_MS);
};
