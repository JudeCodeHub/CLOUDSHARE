import { Router } from "express";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { publicShareLimiter } from "../../middleware/security.js";
import { getFileUrls } from "../../storage/s3.js";
import { FOLDER_TREE } from "../folders/folders.js";

// Counts the visit and returns the share, if the link still works
const openShare = async (token) => {
  const { rows } = await query(
    `UPDATE shares s SET access_count = access_count + 1
     FROM users u
     WHERE s.token = $1 AND u.id = s.owner_id
       AND (s.expires_at IS NULL OR s.expires_at > now())
       AND (
         EXISTS (SELECT 1 FROM files
                 WHERE id = s.file_id AND trashed_at IS NULL)
         OR EXISTS (SELECT 1 FROM folders
                    WHERE id = s.folder_id AND trashed_at IS NULL)
       )
     RETURNING s.file_id, s.folder_id, s.permission, u.name AS owner_name`,
    [token],
  );
  if (rows.length === 0) {
    throw new HttpError(404, "Shared link not found or expired");
  }
  return rows[0];
};

// Only what a visitor needs: no owner id, storage key or folder ids
const toPublicFile = async (file, canDownload) => ({
  id: file.id,
  name: file.name,
  mime_type: file.mime_type,
  size: file.size,
  ...(await getFileUrls(file, { canDownload })),
});

export const publicSharesRouter = Router();

publicSharesRouter.get(
  "/access/:token",
  publicShareLimiter,
  async (req, res) => {
    const share = await openShare(req.params.token);
    const canDownload = share.permission === "download";
    const common = {
      permission: share.permission,
      owner: { name: share.owner_name },
    };

    if (share.file_id) {
      const { rows } = await query("SELECT * FROM files WHERE id = $1", [
        share.file_id,
      ]);
      const file = await toPublicFile(rows[0], canDownload);
      return res.json({ ...common, resource_type: "file", file });
    }

    // Every file in the folder and its subfolders
    const [folder, files] = await Promise.all([
      query("SELECT id, name FROM folders WHERE id = $1", [share.folder_id]),
      query(
        `${FOLDER_TREE} SELECT * FROM files
         WHERE folder_id IN (SELECT id FROM tree) AND trashed_at IS NULL
         ORDER BY lower(name), id`,
        [share.folder_id],
      ),
    ]);
    res.json({
      ...common,
      resource_type: "folder",
      folder: folder.rows[0],
      files: await Promise.all(
        files.rows.map((file) => toPublicFile(file, canDownload)),
      ),
    });
  },
);
