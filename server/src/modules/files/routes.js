import { Router } from "express";
import { z } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";
import { fileSort, searchText } from "../../lib/sorting.js";
import { idParams, itemName, validate } from "../../middleware/validate.js";
import { getDownloadUrl, getPreviewUrl } from "../../storage/s3.js";
import { checkFolder, folderRef } from "../folders/folders.js";
import { FILE_COLUMNS, toFile, toFiles } from "./files.js";

export const filesRouter = Router();

filesRouter.get(
  "/",
  validate({
    query: z.object({
      folder_id: folderRef.optional(),
      search: searchText,
      sort: fileSort,
    }),
  }),
  async (req, res) => {
    const { folder_id, search, sort } = req.valid.query;
    const { rows } = await query(
      `SELECT ${FILE_COLUMNS} FROM files
       WHERE owner_id = $1 AND trashed_at IS NULL
         AND ($2 OR folder_id IS NOT DISTINCT FROM $3)
         AND strpos(lower(name), lower($4)) > 0
       ORDER BY ${sort}`,
      [req.userId, folder_id === undefined, folder_id ?? null, search],
    );
    res.json({ files: await toFiles(rows) });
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
    const { rows } = await query(
      `UPDATE files SET name = $3, updated_at = now()
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
       RETURNING ${FILE_COLUMNS}`,
      [req.valid.params.id, req.userId, req.valid.body.name],
    );
    if (rows.length === 0) throw notFound("File");
    res.json({ file: await toFile(rows[0]) });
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
