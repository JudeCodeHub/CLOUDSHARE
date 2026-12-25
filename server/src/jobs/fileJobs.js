import { features } from "../config/env.js";
import { query } from "../db/pool.js";
import { indexText } from "./indexText.js";
import { makeThumbnail } from "./makeThumbnail.js";

// A job queue in PostgreSQL that several servers can share

const MB = 1024 * 1024;
const MAX_ATTEMPTS = 3;
const INTERVAL_MS = 60 * 1000;

const IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const hasText = (type) =>
  type.startsWith("text/") ||
  type === "application/json" ||
  type === "application/pdf";

const getJobKinds = ({ mime_type, size }) => {
  const kinds = [];
  if (IMAGE_TYPES.has(mime_type) && size <= 30 * MB) kinds.push("thumbnail");
  if (hasText(mime_type) && size <= 20 * MB) kinds.push("text");
  return kinds;
};

// Call this in the transaction that saves the file, then runFileJobs() after it
export const addFileJobs = (db, file) =>
  db.query(
    "INSERT INTO file_jobs (file_id, kind) SELECT $1, unnest($2::text[])",
    [file.id, getJobKinds(file)],
  );

const HANDLERS = {
  thumbnail: makeThumbnail,
  // Without AI nothing reads the text. The jobs wait until it is turned on.
  ...(features.ai && { text: indexText }),
};

// SKIP LOCKED makes two workers take two different jobs
const takeJob = async () => {
  const { rows } = await query(
    `WITH job AS (
       UPDATE file_jobs
       SET attempts = attempts + 1, run_at = now() + interval '5 minutes'
       WHERE (file_id, kind) = (
         SELECT file_id, kind FROM file_jobs
         WHERE run_at <= now() AND kind = ANY($1)
         ORDER BY run_at LIMIT 1
         FOR UPDATE SKIP LOCKED
       )
       RETURNING *
     )
     SELECT job.kind, job.attempts, f.id, f.owner_id, f.mime_type, f.s3_key
     FROM job JOIN files f ON f.id = job.file_id`,
    [Object.keys(HANDLERS)],
  );
  return rows[0];
};

const runJob = async ({ kind, attempts, ...file }) => {
  let isDone = true;
  // More attempts than allowed means that the last one crashed the server
  if (attempts <= MAX_ATTEMPTS) {
    try {
      await HANDLERS[kind](file);
    } catch (error) {
      console.error(`Job ${kind} failed for file ${file.id}:`, error);
      isDone = attempts === MAX_ATTEMPTS;
    }
  }
  if (isDone) {
    await query("DELETE FROM file_jobs WHERE file_id = $1 AND kind = $2", [
      file.id,
      kind,
    ]);
  }
};

let isRunning = false;
let shouldRunAgain = false;

// Works through the queue one job at a time, to leave the server free for users
export const runFileJobs = async () => {
  shouldRunAgain = true;
  if (isRunning) return;
  isRunning = true;
  try {
    while (shouldRunAgain) {
      shouldRunAgain = false;
      let job;
      while ((job = await takeJob())) await runJob(job);
    }
  } catch (error) {
    // The jobs stay in the queue for the next run
    console.error("File jobs stopped:", error);
  } finally {
    isRunning = false;
  }
};

export const startFileJobs = () => {
  runFileJobs();
  return setInterval(runFileJobs, INTERVAL_MS);
};
