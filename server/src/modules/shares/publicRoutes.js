import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import {
  publicShareLimiter,
  unlockLimiter,
} from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import {
  getDownloadUrl,
  getPreviewUrl,
  getThumbnailUrl,
} from "../../storage/s3.js";
import { verifyPassword } from "../auth/passwords.js";
import { FOLDER_TREE } from "../folders/folders.js";
import { isLocked, unlockShare } from "./unlock.js";

const usedUp = () =>
  new HttpError(410, "This link has reached its download limit");

// Finds a link that still works: not expired, and its item is not in trash
const findShare = async (token) => {
  const { rows } = await query(
    `SELECT s.*, u.name AS owner_name FROM shares s
     JOIN users u ON u.id = s.owner_id
     LEFT JOIN files f ON f.id = s.file_id
     LEFT JOIN folders d ON d.id = s.folder_id
     WHERE s.token = $1 AND (s.expires_at IS NULL OR s.expires_at > now())
       AND coalesce(f.trashed_at, d.trashed_at) IS NULL`,
    [token],
  );
  if (rows.length === 0) {
    throw new HttpError(404, "Shared link not found or expired");
  }
  return rows[0];
};

// The shared file, or every file in the shared folder and its subfolders
const listSharedFiles = async (share) => {
  const { rows } = share.file_id
    ? await query("SELECT * FROM files WHERE id = $1", [share.file_id])
    : await query(
        `${FOLDER_TREE} SELECT * FROM files
         WHERE folder_id IN (SELECT id FROM tree) AND trashed_at IS NULL
         ORDER BY lower(name), id`,
        [share.folder_id],
      );
  return rows;
};

// A limited link has no preview, because saving it would not be counted
const toPublicFile = async (file, share) => ({
  id: file.id,
  name: file.name,
  mime_type: file.mime_type,
  size: file.size,
  ...(share.max_downloads === null
    ? {
        preview_url: await getPreviewUrl(file),
        thumbnail_url:
          file.thumbnail_key && (await getThumbnailUrl(file.thumbnail_key)),
      }
    : { preview_url: null, thumbnail_url: null }),
});

export const publicSharesRouter = Router();

publicSharesRouter.get(
  "/access/:token",
  publicShareLimiter,
  async (req, res) => {
    const share = await findShare(req.params.token);
    if (isLocked(req, share)) return res.json({ requires_password: true });

    const { max_downloads, download_count } = share;
    if (max_downloads !== null && download_count >= max_downloads) {
      throw usedUp();
    }

    const [files, folder] = await Promise.all([
      listSharedFiles(share),
      share.folder_id &&
        query("SELECT id, name, icon, color FROM folders WHERE id = $1", [
          share.folder_id,
        ]),
      query("UPDATE shares SET access_count = access_count + 1 WHERE id = $1", [
        share.id,
      ]),
    ]);
    const publicFiles = await Promise.all(
      files.map((file) => toPublicFile(file, share)),
    );
    res.json({
      permission: share.permission,
      owner: { name: share.owner_name },
      downloads_left:
        max_downloads === null ? null : max_downloads - download_count,
      ...(folder
        ? {
            resource_type: "folder",
            folder: folder.rows[0],
            files: publicFiles,
          }
        : { resource_type: "file", file: publicFiles[0] }),
    });
  },
);

publicSharesRouter.post(
  "/access/:token/unlock",
  unlockLimiter,
  validate({ body: z.object({ password: z.string("Enter the password") }) }),
  async (req, res) => {
    const share = await findShare(req.params.token);
    if (
      share.password_hash &&
      !(await verifyPassword(req.valid.body.password, share.password_hash))
    ) {
      // Not 401, which the app reads as an ended login session
      throw new HttpError(403, "Incorrect password");
    }
    if (share.password_hash) unlockShare(res, share);
    res.json({ message: "Link unlocked" });
  },
);

publicSharesRouter.post(
  "/access/:token/download",
  publicShareLimiter,
  validate({ body: z.object({ file_id: z.uuid("Invalid file") }) }),
  async (req, res) => {
    const share = await findShare(req.params.token);
    if (isLocked(req, share)) {
      throw new HttpError(403, "This link needs a password");
    }
    if (share.permission !== "download") {
      throw new HttpError(403, "This link is view-only");
    }
    const files = await listSharedFiles(share);
    const file = files.find((f) => f.id === req.valid.body.file_id);
    if (!file) throw notFound("File");

    // One step, so two visitors can't both take the last download
    const { rows } = await query(
      `UPDATE shares SET download_count = download_count + 1
       WHERE id = $1 AND (max_downloads IS NULL OR download_count < max_downloads)
       RETURNING max_downloads - download_count AS downloads_left`,
      [share.id],
    );
    if (rows.length === 0) throw usedUp();
    res.json({
      download_url: await getDownloadUrl(file),
      downloads_left: rows[0].downloads_left,
    });
  },
);
