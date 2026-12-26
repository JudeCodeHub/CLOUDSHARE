import { z } from "zod";
import { HttpError, notFound } from "../../lib/errors.js";
import { checkFolder } from "../folders/folders.js";

const ids = z
  .array(z.uuid("Invalid id"))
  .max(1000, "Select at most 1000 items")
  .default([]);

// Folders and files that were selected together
export const selection = z
  .object({ folder_ids: ids, file_ids: ids })
  .refine(
    (items) => items.folder_ids.length + items.file_ids.length > 0,
    "Select at least one item",
  );

// The selected folders of user $2 that are not in trash, and all folders inside
const ACTIVE_TREE = `
  WITH RECURSIVE tree AS (
    SELECT id FROM folders
    WHERE id = ANY($1) AND owner_id = $2 AND trashed_at IS NULL
    UNION
    SELECT f.id FROM folders f JOIN tree ON f.parent_id = tree.id
    WHERE f.trashed_at IS NULL
  )`;

// Everything gets the same trashed_at, because now() is fixed in a transaction
export const trashItems = async (db, userId, { folder_ids, file_ids }) => {
  const files = await db.query(
    `${ACTIVE_TREE} UPDATE files SET trashed_at = now()
     WHERE owner_id = $2 AND trashed_at IS NULL
       AND (id = ANY($3) OR folder_id IN (SELECT id FROM tree))`,
    [folder_ids, userId, file_ids],
  );
  const folders = await db.query(
    `${ACTIVE_TREE} UPDATE folders SET trashed_at = now()
     WHERE id IN (SELECT id FROM tree)`,
    [folder_ids, userId],
  );
  if (files.rowCount + folders.rowCount === 0) throw notFound("Items");
};

export const restoreItems = async (db, userId, { folder_ids, file_ids }) => {
  // Only what was deleted together with the selected folders
  const { rows } = await db.query(
    `WITH RECURSIVE tree AS (
       SELECT id, trashed_at FROM folders
       WHERE id = ANY($1) AND owner_id = $2 AND trashed_at IS NOT NULL
       UNION
       SELECT f.id, f.trashed_at FROM folders f
       JOIN tree ON f.parent_id = tree.id AND f.trashed_at = tree.trashed_at
     )
     SELECT id FROM tree`,
    [folder_ids, userId],
  );
  const treeIds = rows.map((row) => row.id);
  const files = await db.query(
    `UPDATE files SET trashed_at = NULL
     WHERE owner_id = $1 AND trashed_at IS NOT NULL
       AND (id = ANY($2) OR EXISTS (
         SELECT 1 FROM folders d WHERE d.id = files.folder_id
           AND d.id = ANY($3) AND d.trashed_at = files.trashed_at
       ))`,
    [userId, file_ids, treeIds],
  );
  if (files.rowCount + treeIds.length === 0) throw notFound("Items");
  await db.query("UPDATE folders SET trashed_at = NULL WHERE id = ANY($1)", [
    treeIds,
  ]);

  // Items whose old folder is still in trash go to My Drive
  await db.query(
    `UPDATE folders SET parent_id = NULL
     FROM folders p
     WHERE folders.id = ANY($1) AND p.id = folders.parent_id
       AND p.trashed_at IS NOT NULL`,
    [treeIds],
  );
  await db.query(
    `UPDATE files SET folder_id = NULL
     FROM folders p
     WHERE files.id = ANY($1) AND files.owner_id = $2
       AND files.trashed_at IS NULL AND p.id = files.folder_id
       AND p.trashed_at IS NOT NULL`,
    [file_ids, userId],
  );
};

// Resolves to how many of the items were moved
export const moveItems = async (
  db,
  userId,
  { folder_ids, file_ids },
  targetId,
) => {
  await checkFolder(db, userId, targetId);
  const inside = await db.query(
    `${ACTIVE_TREE} SELECT 1 FROM tree WHERE id = $3`,
    [folder_ids, userId, targetId],
  );
  if (inside.rowCount > 0) {
    throw new HttpError(400, "A folder can't be moved into itself");
  }
  const move = (table, column, itemIds) =>
    db.query(
      `UPDATE ${table} SET ${column} = $3, updated_at = now()
       WHERE id = ANY($1) AND owner_id = $2 AND trashed_at IS NULL`,
      [itemIds, userId, targetId],
    );
  const folders = await move("folders", "parent_id", folder_ids);
  const files = await move("files", "folder_id", file_ids);
  const count = folders.rowCount + files.rowCount;
  if (count === 0) throw notFound("Items");
  return count;
};

// Only items in trash. The database also deletes what is inside the folders.
export const deleteItems = async (db, userId, { folder_ids, file_ids }) => {
  const remove = (table, itemIds) =>
    db.query(
      `DELETE FROM ${table}
       WHERE id = ANY($1) AND owner_id = $2 AND trashed_at IS NOT NULL`,
      [itemIds, userId],
    );
  const files = await remove("files", file_ids);
  const folders = await remove("folders", folder_ids);
  if (files.rowCount + folders.rowCount === 0) throw notFound("Items");
};
