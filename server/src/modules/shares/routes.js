import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";
import { idParams, validate } from "../../middleware/validate.js";

// Share links with the file or folder they point to. Links to items in trash are
// left out; they work again once the item is restored.
const SELECT_SHARES = `
  SELECT s.id, s.token, s.permission, s.expires_at, s.access_count,
    s.created_at, s.updated_at,
    CASE WHEN s.file_id IS NULL THEN 'folder' ELSE 'file' END AS resource_type,
    coalesce(s.file_id, s.folder_id) AS resource_id,
    json_build_object(
      'id', coalesce(f.id, d.id),
      'name', coalesce(f.name, d.name),
      'mime_type', f.mime_type,
      'size', f.size
    ) AS resource
  FROM shares s
  LEFT JOIN files f ON f.id = s.file_id
  LEFT JOIN folders d ON d.id = s.folder_id
  WHERE s.owner_id = $1 AND coalesce(f.trashed_at, d.trashed_at) IS NULL`;

const createBody = z.object({
  resource_type: z.enum(["file", "folder"], "Invalid item type"),
  resource_id: z.uuid("Invalid id"),
  permission: z.enum(["view", "download"], "Invalid permission"),
  expires_at: z.iso
    .datetime({ offset: true, error: "Invalid expiry date" })
    .refine((date) => new Date(date) > new Date(), "Expiry must be in the future")
    .nullable()
    .default(null),
});

export const sharesRouter = Router();

sharesRouter.get("/", async (req, res) => {
  const { rows } = await query(`${SELECT_SHARES} ORDER BY s.created_at DESC`, [
    req.userId,
  ]);
  res.json({ shares: rows });
});

// An item has one link. If it already exists, it is returned unchanged.
sharesRouter.post("/", validate({ body: createBody }), async (req, res) => {
  const { resource_type, resource_id, permission, expires_at } = req.valid.body;
  const [table, column] =
    resource_type === "file" ? ["files", "file_id"] : ["folders", "folder_id"];

  const { rowCount } = await query(
    `INSERT INTO shares (owner_id, token, ${column}, permission, expires_at)
     SELECT owner_id, $3, id, $4, $5 FROM ${table}
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
     ON CONFLICT (${column}) DO NOTHING`,
    [
      resource_id,
      req.userId,
      randomBytes(24).toString("base64url"),
      permission,
      expires_at,
    ],
  );
  const { rows } = await query(`${SELECT_SHARES} AND s.${column} = $2`, [
    req.userId,
    resource_id,
  ]);
  if (rows.length === 0) throw notFound("Item");
  res
    .status(rowCount > 0 ? 201 : 200)
    .json({ share: rows[0], is_existing: rowCount === 0 });
});

sharesRouter.delete("/:id", validate({ params: idParams }), async (req, res) => {
  const { rowCount } = await query(
    "DELETE FROM shares WHERE id = $1 AND owner_id = $2",
    [req.valid.params.id, req.userId],
  );
  if (rowCount === 0) throw notFound("Share link");
  res.json({ message: "Share link revoked" });
});
