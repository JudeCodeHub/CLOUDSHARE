import { randomUUID } from "node:crypto";
import { Transform, pipeline } from "node:stream";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { env } from "../../config/env.js";
import { query, withUserLock } from "../../db/pool.js";
import { queueObjectDeletion } from "../../jobs/cleanup.js";
import { HttpError } from "../../lib/errors.js";
import { itemName } from "../../middleware/validate.js";
import { uploadObject } from "../../storage/s3.js";
import { checkFolder, folderRef } from "../folders/folders.js";
import { FILE_COLUMNS } from "./files.js";

const MAX_FILES = 100;

const storageFull = () =>
  new HttpError(413, "Not enough storage space for this upload");

const getFreeSpace = async (db, userId) => {
  const { rows } = await db.query(
    `SELECT storage_limit - (SELECT coalesce(sum(size), 0)::bigint FROM files
                             WHERE owner_id = users.id) AS free
     FROM users WHERE id = $1`,
    [userId],
  );
  return rows[0].free;
};

// Sends each file straight to S3 as it arrives, so nothing is kept in memory or
// on disk. req.freeSpace is shared by all files in the request.
const s3Engine = {
  _handleFile(req, file, callback) {
    const key = `users/${req.userId}/${randomUUID()}`;
    req.uploadedKeys.push(key);

    let size = 0;
    const counter = new Transform({
      transform(chunk, _encoding, done) {
        size += chunk.length;
        req.freeSpace -= chunk.length;
        if (req.freeSpace < 0) done(storageFull());
        else done(null, chunk);
      },
    });
    // Errors reach uploadObject through the stream, which then rejects
    pipeline(file.stream, counter, () => {});

    uploadObject(key, counter, file.mimetype).then(
      () => callback(null, { key, size }),
      (error) => {
        counter.destroy();
        callback(error);
      },
    );
  },
  // The route removes everything itself if the upload fails
  _removeFile(_req, _file, callback) {
    callback(null);
  },
};

const receiveFiles = multer({
  storage: s3Engine,
  defParamCharset: "utf8",
  limits: {
    fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024,
    files: MAX_FILES,
    fields: 10,
  },
}).array("files");

const uploadBody = z.object({ folder_id: folderRef.default(null) });

const mimeType = (file) =>
  /^[\w.+-]+\/[\w.+-]+$/.test(file.mimetype)
    ? file.mimetype
    : "application/octet-stream";

const saveFiles = (userId, folderId, uploaded) =>
  withUserLock(userId, async (db) => {
    await checkFolder(db, userId, folderId);
    // Checked again: another upload may have finished in the meantime
    const totalSize = uploaded.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > (await getFreeSpace(db, userId))) throw storageFull();

    const files = [];
    for (const file of uploaded) {
      const name = itemName.parse(file.originalname);
      const { rows } = await db.query(
        `INSERT INTO files
           (owner_id, folder_id, name, original_name, mime_type, size, s3_key)
         VALUES ($1, $2, $3, $3, $4, $5, $6) RETURNING ${FILE_COLUMNS}`,
        [userId, folderId, name, mimeType(file), file.size, file.key],
      );
      files.push(rows[0]);
    }
    return files;
  });

export const uploadRouter = Router();

uploadRouter.post("/upload", async (req, res) => {
  req.uploadedKeys = [];
  req.freeSpace = await getFreeSpace({ query }, req.userId);
  try {
    await new Promise((resolve, reject) => {
      receiveFiles(req, res, (error) => (error ? reject(error) : resolve()));
    });
    if (!req.files?.length) throw new HttpError(400, "Choose a file to upload");
    const { folder_id } = uploadBody.parse(req.body);
    const files = await saveFiles(req.userId, folder_id, req.files);
    res.status(201).json({ files });
  } catch (error) {
    await queueObjectDeletion(req.uploadedKeys);
    throw error;
  }
});
