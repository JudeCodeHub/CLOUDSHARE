import { Router } from "express";
import { z } from "zod";
import { withUserLock } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { folderSort, searchText } from "../../lib/sorting.js";
import { idParams, itemName, validate } from "../../middleware/validate.js";
import {
  checkFolder,
  createFolder,
  FOLDER_COLUMNS,
  FOLDER_TREE,
  folderLook,
  folderRef,
  getAncestors,
  getFolder,
  listFolders,
  renameFolder,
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
    body: z.object({
      name: itemName,
      parent_id: folderRef.default(null),
      ...folderLook,
    }),
  }),
  async (req, res) => {
    const { name, parent_id, ...look } = req.valid.body;
    const folder = await createFolder(req.userId, name, parent_id, look);
    res.status(201).json({ folder });
  },
);

foldersRouter.get("/:id", validate({ params: idParams }), async (req, res) => {
  const folder = await getFolder(req.userId, req.valid.params.id);
  res.json({ folder, breadcrumbs: await getAncestors(folder.id) });
});

foldersRouter.patch(
  "/:id/rename",
  validate({
    params: idParams,
    body: z.object({ name: itemName, ...folderLook }),
  }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { name, ...look } = req.valid.body;
    res.json({ folder: await renameFolder(req.userId, id, name, look) });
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
