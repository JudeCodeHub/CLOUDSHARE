import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { query, withUserLock } from "../../db/pool.js";
import { runFileJobs } from "../../jobs/fileJobs.js";
import { HttpError } from "../../lib/errors.js";
import {
  publicShareLimiter,
  requestUploadLimiter,
} from "../../middleware/security.js";
import { getFreeSpace } from "../files/files.js";
import { createReceiver, insertFiles, totalSize } from "../files/receive.js";
import { REQUEST_STATUS } from "./requests.js";
import { emitChanged } from "../../realtime/socket.js";

const MAX_FILES = 20;
const MAX_FILE_SIZE_MB = Math.min(100, env.MAX_FILE_SIZE_MB);

// Doesn't tell strangers whether the drive or the request is full
const FULL_MESSAGE = "The owner can't receive more files right now";

const CLOSED_MESSAGES = {
  closed: "This request is closed",
  expired: "The deadline for this request has passed",
  in_trash: "This request is closed",
};

const receive = createReceiver({ maxFiles: MAX_FILES });

const uploadBody = z.object({
  name: z
    .string("Enter your name")
    .trim()
    .min(1, "Enter your name")
    .max(100, "Name is too long"),
});

const findOpenRequest = async (db, token) => {
  const { rows } = await db.query(
    `SELECT r.*, u.name AS owner_name, ${REQUEST_STATUS} AS status
     FROM file_requests r
     JOIN users u ON u.id = r.owner_id
     JOIN folders d ON d.id = r.folder_id
     WHERE r.token = $1`,
    [token],
  );
  if (rows.length === 0) throw new HttpError(404, "File request not found");
  const [request] = rows;
  if (request.status !== "open") {
    throw new HttpError(410, CLOSED_MESSAGES[request.status]);
  }
  return request;
};

// The space left in both the owner's drive and the request itself
const getRequestSpace = async (db, request) => {
  const { rows } = await db.query(
    `SELECT $2 - coalesce(sum(size), 0)::bigint AS free FROM files
     WHERE request_id = $1`,
    [request.id, request.max_total_size],
  );
  return Math.min(rows[0].free, await getFreeSpace(db, request.owner_id));
};

export const publicRequestsRouter = Router();

publicRequestsRouter.get(
  "/access/:token",
  publicShareLimiter,
  async (req, res) => {
    const request = await findOpenRequest({ query }, req.params.token);
    res.json({
      title: request.title,
      message: request.message,
      expires_at: request.expires_at,
      owner: { name: request.owner_name },
      max_files: MAX_FILES,
      max_file_size: MAX_FILE_SIZE_MB * 1024 * 1024,
    });
  },
);

publicRequestsRouter.post(
  "/access/:token/upload",
  requestUploadLimiter,
  async (req, res) => {
    const { token } = req.params;
    const request = await findOpenRequest({ query }, token);
    const ownerId = request.owner_id;
    const freeSpace = await getRequestSpace({ query }, request);
    const files = await receive(
      req,
      res,
      {
        ownerId,
        freeSpace,
        fullMessage: FULL_MESSAGE,
        maxFileSizeMb: MAX_FILE_SIZE_MB,
      },
      (uploaded) => {
        const { name } = uploadBody.parse(req.body);
        return withUserLock(ownerId, async (db) => {
          // Checked again, because the request may have closed during the upload
          const current = await findOpenRequest(db, token);
          if (totalSize(uploaded) > (await getRequestSpace(db, current))) {
            throw new HttpError(413, FULL_MESSAGE);
          }
          return insertFiles(
            db,
            {
              ownerId,
              folderId: current.folder_id,
              requestId: current.id,
              uploaderName: name,
            },
            uploaded,
          );
        });
      },
    );
    runFileJobs();
    emitChanged(ownerId);
    res.status(201).json({ file_count: files.length });
  },
);
