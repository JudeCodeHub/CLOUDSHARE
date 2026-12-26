import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { idParams, validate } from "../../middleware/validate.js";
import { hashPassword, passwordSchema } from "../auth/passwords.js";

// Leaves out links to items in trash, which work again after a restore
const SELECT_SHARES = `
  SELECT s.id, s.token, s.permission, s.expires_at, s.access_count,
    s.max_downloads, s.download_count, s.password_hash IS NOT NULL AS has_password,
    s.created_at, s.updated_at,
    CASE WHEN s.file_id IS NULL THEN 'folder' ELSE 'file' END AS resource_type,
    coalesce(s.file_id, s.folder_id) AS resource_id,
    json_build_object(
      'id', coalesce(f.id, d.id),
      'name', coalesce(f.name, d.name),
      'mime_type', f.mime_type,
      'size', f.size,
      'icon', d.icon,
      'color', d.color
    ) AS resource
  FROM shares s
  LEFT JOIN files f ON f.id = s.file_id
  LEFT JOIN folders d ON d.id = s.folder_id
  WHERE s.owner_id = $1 AND coalesce(f.trashed_at, d.trashed_at) IS NULL`;

const settings = {
  permission: z.enum(["view", "download"], "Invalid permission"),
  expires_at: z.iso
    .datetime({ offset: true, error: "Invalid expiry date" })
    .refine(
      (date) => new Date(date) > new Date(),
      "Expiry must be in the future",
    )
    .nullable()
    .default(null),
  max_downloads: z
    .int("Invalid download limit")
    .min(1, "Invalid download limit")
    .max(1000, "Invalid download limit")
    .nullable()
    .default(null),
  password: passwordSchema(4).nullable(),
};

const createBody = z.object({
  resource_type: z.enum(["file", "folder"], "Invalid item type"),
  resource_id: z.uuid("Invalid id"),
  ...settings,
  password: settings.password.default(null),
});

// Replaces all settings, but leaving out the password keeps the current one
const updateBody = z.object({
  ...settings,
  password: settings.password.optional(),
});

const CHECK_VIOLATION = "23514";

const saveShare = async (sql, params) => {
  try {
    return await query(sql, params);
  } catch (error) {
    if (error.code !== CHECK_VIOLATION) throw error;
    throw new HttpError(
      400,
      "Download limits only work for files that can be downloaded",
    );
  }
};

export const sharesRouter = Router();

sharesRouter.get("/", async (req, res) => {
  const { rows } = await query(`${SELECT_SHARES} ORDER BY s.created_at DESC`, [
    req.userId,
  ]);
  res.json({ shares: rows });
});

// An item has one link. If it already exists, it is returned unchanged.
sharesRouter.post("/", validate({ body: createBody }), async (req, res) => {
  const {
    resource_type,
    resource_id,
    permission,
    expires_at,
    max_downloads,
    password,
  } = req.valid.body;
  const [table, column] =
    resource_type === "file" ? ["files", "file_id"] : ["folders", "folder_id"];

  const { rowCount } = await saveShare(
    `INSERT INTO shares (owner_id, token, ${column}, permission, expires_at,
       max_downloads, password_hash)
     SELECT owner_id, $3, id, $4, $5, $6, $7 FROM ${table}
     WHERE id = $1 AND owner_id = $2 AND trashed_at IS NULL
     ON CONFLICT (${column}) DO NOTHING`,
    [
      resource_id,
      req.userId,
      randomBytes(24).toString("base64url"),
      permission,
      expires_at,
      max_downloads,
      password && (await hashPassword(password)),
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

sharesRouter.patch(
  "/:id",
  validate({ params: idParams, body: updateBody }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { permission, expires_at, max_downloads, password } = req.valid.body;
    await saveShare(
      `UPDATE shares SET permission = $3, expires_at = $4, max_downloads = $5,
         password_hash = CASE WHEN $6 THEN password_hash ELSE $7 END,
         updated_at = now()
       WHERE id = $1 AND owner_id = $2`,
      [
        id,
        req.userId,
        permission,
        expires_at,
        max_downloads,
        password === undefined,
        password ? await hashPassword(password) : null,
      ],
    );
    const { rows } = await query(`${SELECT_SHARES} AND s.id = $2`, [
      req.userId,
      id,
    ]);
    if (rows.length === 0) throw notFound("Share link");
    res.json({ share: rows[0] });
  },
);

sharesRouter.delete(
  "/:id",
  validate({ params: idParams }),
  async (req, res) => {
    const { rowCount } = await query(
      "DELETE FROM shares WHERE id = $1 AND owner_id = $2",
      [req.valid.params.id, req.userId],
    );
    if (rowCount === 0) throw notFound("Share link");
    res.json({ message: "Share link revoked" });
  },
);
