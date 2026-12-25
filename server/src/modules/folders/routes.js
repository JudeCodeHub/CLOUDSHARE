import { Router } from "express";
import { z } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { folderSort, searchText } from "../../lib/sorting.js";
import { idParams, itemName, validate } from "../../middleware/validate.js";
import {
  checkFolder,
  FOLDER_COLUMNS,
  FOLDER_TREE,
  folderRef,
  getAncestors,
  listFolders,
} from "./folders.js";

export const foldersRouter = Router();

foldersRouter.get(
  "/",
  validate({
    query: z.object({
      parent_id: folderRef.optional(),
      search: searchText,
      sort: folderSort,
    }),
  }),
  async (req, res) => {
    const { parent_id, search, sort } = req.valid.query;
    const folders = await listFolders(req.userId, {
      parentId: parent_id,
      search,
      orderBy: sort,
    });
    res.json({ folders });
  },
);

foldersRouter.post(
  "/",
  validate({
    body: z.object({ name: itemName, parent_id: folderRef.default(null) }),
  }),
  async (req, res) => {
    const { name, parent_id } = req.valid.body;
    const folder = await withUserLock(req.userId, async (db) => {
      await checkFolder(db, req.userId, parent_id);
      const { rows } = await db.query(
        `INSERT INTO folders (owner_id, parent_id, name) VALUES ($1, $2, $3)
         RETURNING ${FOLDER_COLUMNS}`,
        [req.userId, parent_id, name],
      );
      return rows[0];
    });
    res.status(201).json({ folder });
  },
);

foldersRouter.get("/:id", validate({ params: idParams }), async (req, res) => {
  const { rows } = await query(
    `SELECT ${FOLDER_COLUMNS} FROM folders
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
    [req.valid.params.id, req.userId],
  );
  if (rows.length === 0) throw notFound("Folder");
  res.json({ folder: rows[0], breadcrumbs: await getAncestors(rows[0].id) });
});

foldersRouter.patch(
  "/:id/rename",
  validate({ params: idParams, body: z.object({ name: itemName }) }),
  async (req, res) => {
    const { rows } = await query(
      `UPDATE folders SET name = $3, updated_at = now()
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
       RETURNING ${FOLDER_COLUMNS}`,
      [req.valid.params.id, req.userId, req.valid.body.name],
    );
    if (rows.length === 0) throw notFound("Folder");
    res.json({ folder: rows[0] });
  },
);

foldersRouter.patch(
  "/:id/move",
  validate({ params: idParams, body: z.object({ target_parent: folderRef }) }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { target_parent } = req.valid.body;
    const folder = await withUserLock(req.userId, async (db) => {
      await checkFolder(db, req.userId, id);
      await checkFolder(db, req.userId, target_parent);
      const inside = await db.query(
        `${FOLDER_TREE} SELECT 1 FROM tree WHERE id = $2`,
        [id, target_parent],
      );
      if (inside.rowCount > 0) {
        throw new HttpError(400, "A folder can't be moved into itself");
      }
      const { rows } = await db.query(
        `UPDATE folders SET parent_id = $2, updated_at = now() WHERE id = $1
         RETURNING ${FOLDER_COLUMNS}`,
        [id, target_parent],
      );
      return rows[0];
    });
    res.json({ folder });
  },
);
