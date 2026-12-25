import { Router } from "express";
import { query, withUserLock } from "../../db/pool.js";
import { purgeInBackground } from "../../jobs/cleanup.js";
import { notFound } from "../../lib/errors.js";
import { idParams, validate } from "../../middleware/validate.js";
import { FILE_COLUMNS } from "../files/files.js";
import { FOLDER_COLUMNS, FOLDER_TREE } from "../folders/folders.js";

// Deleting a folder also puts its contents in trash. They all get the same
// trashed_at (now() is fixed within a transaction), which is how a restore tells
// them apart from items the user had already deleted separately.

// SQL for a restored item's parent: My Drive if the old one is itself in trash
const activeParent = (column) => `(
  SELECT p.id FROM folders p WHERE p.id = ${column} AND p.trashed_at IS NULL
)`;

const withId = validate({ params: idParams });

export const trashRouter = Router();

trashRouter.get("/trash", async (req, res) => {
  // Contents of a deleted folder are represented by the folder itself
  const listTrash = (table, columns, parentColumn) =>
    query(
      `SELECT ${columns} FROM ${table} item
       WHERE owner_id = $1 AND trashed_at IS NOT NULL AND NOT EXISTS (
         SELECT 1 FROM folders p
         WHERE p.id = item.${parentColumn} AND p.trashed_at = item.trashed_at
       )
       ORDER BY trashed_at DESC, lower(name)`,
      [req.userId],
    );
  const [folders, files] = await Promise.all([
    listTrash("folders", FOLDER_COLUMNS, "parent_id"),
    listTrash("files", FILE_COLUMNS, "folder_id"),
  ]);
  res.json({ folders: folders.rows, files: files.rows });
});

trashRouter.delete("/trash/empty", async (req, res) => {
  await withUserLock(req.userId, async (db) => {
    for (const table of ["files", "folders"]) {
      await db.query(
        `DELETE FROM ${table} WHERE owner_id = $1 AND trashed_at IS NOT NULL`,
        [req.userId],
      );
    }
  });
  purgeInBackground();
  res.json({ message: "Trash emptied" });
});

trashRouter.delete("/files/:id", withId, async (req, res) => {
  const { rowCount } = await withUserLock(req.userId, (db) =>
    db.query(
      `UPDATE files SET trashed_at = now()
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
      [req.valid.params.id, req.userId],
    ),
  );
  if (rowCount === 0) throw notFound("File");
  res.json({ message: "File moved to trash" });
});

trashRouter.delete("/folders/:id", withId, async (req, res) => {
  const { id } = req.valid.params;
  await withUserLock(req.userId, async (db) => {
    const { rowCount } = await db.query(
      `SELECT 1 FROM folders
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL`,
      [id, req.userId],
    );
    if (rowCount === 0) throw notFound("Folder");
    await db.query(
      `${FOLDER_TREE} UPDATE files SET trashed_at = now()
       WHERE folder_id IN (SELECT id FROM tree) AND trashed_at IS NULL`,
      [id],
    );
    await db.query(
      `${FOLDER_TREE} UPDATE folders SET trashed_at = now()
       WHERE id IN (SELECT id FROM tree) AND trashed_at IS NULL`,
      [id],
    );
  });
  res.json({ message: "Folder moved to trash" });
});

trashRouter.post("/files/:id/restore", withId, async (req, res) => {
  const file = await withUserLock(req.userId, async (db) => {
    const { rows } = await db.query(
      `UPDATE files SET trashed_at = NULL, folder_id = ${activeParent("files.folder_id")}
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NOT NULL
       RETURNING ${FILE_COLUMNS}`,
      [req.valid.params.id, req.userId],
    );
    return rows[0];
  });
  if (!file) throw notFound("File");
  res.json({ file });
});

trashRouter.post("/folders/:id/restore", withId, async (req, res) => {
  const { id } = req.valid.params;
  const folder = await withUserLock(req.userId, async (db) => {
    const { rowCount } = await db.query(
      `UPDATE folders SET parent_id = ${activeParent("folders.parent_id")}
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NOT NULL`,
      [id, req.userId],
    );
    if (rowCount === 0) throw notFound("Folder");

    // Files first: both queries compare with the folder's own trashed_at
    const trashedTogether =
      "trashed_at = (SELECT f.trashed_at FROM folders f WHERE f.id = $1)";
    await db.query(
      `${FOLDER_TREE} UPDATE files SET trashed_at = NULL
       WHERE folder_id IN (SELECT id FROM tree) AND ${trashedTogether}`,
      [id],
    );
    await db.query(
      `${FOLDER_TREE} UPDATE folders SET trashed_at = NULL
       WHERE id IN (SELECT id FROM tree) AND ${trashedTogether}`,
      [id],
    );
    const { rows } = await db.query(
      `SELECT ${FOLDER_COLUMNS} FROM folders WHERE id = $1`,
      [id],
    );
    return rows[0];
  });
  res.json({ folder });
});

// Only items in trash can be deleted permanently. The database removes a
// folder's contents with it and queues the stored files for cleanup.
const deletePermanently = (table, label) => async (req, res) => {
  const rowCount = await withUserLock(req.userId, async (db) => {
    const result = await db.query(
      `DELETE FROM ${table}
       WHERE id = $1 AND owner_id = $2 AND trashed_at IS NOT NULL`,
      [req.valid.params.id, req.userId],
    );
    return result.rowCount;
  });
  if (rowCount === 0) throw notFound(label);
  purgeInBackground();
  res.json({ message: `${label} permanently deleted` });
};

trashRouter.delete(
  "/files/:id/permanent",
  withId,
  deletePermanently("files", "File"),
);
trashRouter.delete(
  "/folders/:id/permanent",
  withId,
  deletePermanently("folders", "Folder"),
);
