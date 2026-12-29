import { Router } from "express";
import { z } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";
import { fileSort, searchText } from "../../lib/sorting.js";
import { idParams, itemName, validate } from "../../middleware/validate.js";
import { getDownloadUrl, getPreviewUrl } from "../../storage/s3.js";
import { checkFolder, folderRef } from "../folders/folders.js";
import {
  FILE_COLUMNS,
  listFiles,
  renameFile,
  toFile,
  toFiles,
} from "./files.js";

export const filesRouter = Router();

filesRouter.get(
  "/",
  validate({
    query: z.object({
      folder_id: folderRef.optional(),
      search: searchText,
      sort: fileSort,
      // Without a limit every file is sent, as the website expects
      limit: z.coerce.number("Invalid limit").int().min(1).max(200).optional(),
      offset: z.coerce.number("Invalid offset").int().min(0).default(0),
    }),
  }),
  async (req, res) => {
    const { folder_id, search, sort, limit, offset } = req.valid.query;
    const files = await listFiles(req.userId, {
      folderId: folder_id,
      search,
      orderBy: sort,
      limit,
      offset,
    });
    res.json({ files: await toFiles(files) });
  },
);

filesRouter.get(
  "/:id/preview",
  validate({ params: idParams }),
  async (req, res) => {
    const { rows } = await query(
      `SELECT name, mime_type, s3_key FROM files
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
      [req.valid.params.id, req.userId],
    );
    if (rows.length === 0) throw notFound("File");
    const [preview_url, download_url] = await Promise.all([
      getPreviewUrl(rows[0]),
      // The owner may leave the preview open for a while before downloading
      getDownloadUrl(rows[0], 60 * 60),
    ]);
    res.json({ preview_url, download_url });
  },
);

filesRouter.patch(
  "/:id/rename",
  validate({ params: idParams, body: z.object({ name: itemName }) }),
  async (req, res) => {
    const { params, body } = req.valid;
    const file = await renameFile(req.userId, params.id, body.name);
    res.json({ file: await toFile(file) });
  },
);

filesRouter.patch(
  "/:id/move",
  validate({ params: idParams, body: z.object({ target_folder: folderRef }) }),
  async (req, res) => {
    const { target_folder } = req.valid.body;
    const file = await withUserLock(req.userId, async (db) => {
      await checkFolder(db, req.userId, target_folder);
      const { rows } = await db.query(
        `UPDATE files SET folder_id = $3, updated_at = now()
         WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
         RETURNING ${FILE_COLUMNS}`,
        [req.valid.params.id, req.userId, target_folder],
      );
      return rows[0];
    });
    if (!file) throw notFound("File");
    res.json({ file: await toFile(file) });
  },
);
