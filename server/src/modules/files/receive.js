import { randomUUID } from "node:crypto";
import { Transform, pipeline } from "node:stream";
import multer from "multer";
import { queueObjectDeletion } from "../../jobs/cleanup.js";
import { addFileJobs } from "../../jobs/fileJobs.js";
import { HttpError } from "../../lib/errors.js";
import { itemName } from "../../middleware/validate.js";
import { uploadObject } from "../../storage/s3.js";
import { FILE_COLUMNS } from "./files.js";

// Streams each file straight to S3, without keeping it in memory or on disk
const s3Engine = {
  _handleFile(req, file, callback) {
    const { upload } = req;
    const key = `users/${upload.ownerId}/${randomUUID()}`;
    upload.keys.push(key);

    let size = 0;
    const counter = new Transform({
      transform(chunk, _encoding, done) {
        size += chunk.length;
        upload.freeSpace -= chunk.length;
        if (upload.freeSpace < 0) done(new HttpError(413, upload.fullMessage));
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
  // receive() removes everything itself if the upload fails
  _removeFile(_req, _file, callback) {
    callback(null);
  },
};

// receive() stores the uploads and passes them to save(), or keeps none of them
export const createReceiver = ({ maxFiles }) => {
  const createParser = (maxFileSizeMb) =>
    multer({
      storage: s3Engine,
      defParamCharset: "utf8",
      limits: {
        files: maxFiles,
        fileSize: maxFileSizeMb * 1024 * 1024,
        fields: 10,
        fieldSize: 10 * 1024,
      },
    }).array("files");

  const toHttpError = (error, maxFileSizeMb) => {
    if (!(error instanceof multer.MulterError)) return error;
    if (error.code === "LIMIT_FILE_SIZE") {
      return new HttpError(413, `Files can be at most ${maxFileSizeMb} MB`);
    }
    if (error.code === "LIMIT_FILE_COUNT") {
      return new HttpError(400, `Upload at most ${maxFiles} files at once`);
    }
    return new HttpError(400, "Invalid upload");
  };

  return async (req, res, options, save) => {
    const { ownerId, freeSpace, fullMessage, maxFileSizeMb } = options;
    const parse = createParser(maxFileSizeMb);
    req.upload = { ownerId, freeSpace, fullMessage, keys: [] };
    try {
      await new Promise((resolve, reject) => {
        parse(req, res, (error) =>
          error ? reject(toHttpError(error, maxFileSizeMb)) : resolve(),
        );
      });
      if (!req.files?.length) {
        throw new HttpError(400, "Choose a file to upload");
      }
      return await save(req.files);
    } catch (error) {
      await queueObjectDeletion(req.upload.keys);
      throw error;
    }
  };
};

export const totalSize = (uploaded) =>
  uploaded.reduce((sum, file) => sum + file.size, 0);

const mimeType = (file) =>
  /^[\w.+-]+\/[\w.+-]+$/.test(file.mimetype)
    ? file.mimetype
    : "application/octet-stream";

// Call runFileJobs() after the transaction that uses this
export const insertFiles = async (
  db,
  { ownerId, folderId, requestId = null, uploaderName = null },
  uploaded,
) => {
  const files = [];
  for (const file of uploaded) {
    const { rows } = await db.query(
      `INSERT INTO files (owner_id, folder_id, name, original_name, mime_type,
         size, s3_key, request_id, uploader_name)
       VALUES ($1, $2, $3, $3, $4, $5, $6, $7, $8) RETURNING ${FILE_COLUMNS}`,
      [
        ownerId,
        folderId,
        itemName.parse(file.originalname),
        mimeType(file),
        file.size,
        file.key,
        requestId,
        uploaderName,
      ],
    );
    await addFileJobs(db, rows[0]);
    files.push(rows[0]);
  }
  return files;
};
