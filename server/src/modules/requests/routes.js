import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { query, withUserLock } from "../../db/pool.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { idParams, validate } from "../../middleware/validate.js";
import { checkFolder } from "../folders/folders.js";
import { getLimits } from "../plans/plans.js";
import { REQUEST_STATUS } from "./requests.js";

const SELECT_REQUESTS = `
  SELECT r.id, r.token, r.title, r.message, r.folder_id,
    d.name AS folder_name, r.expires_at,
    r.created_at, r.updated_at, ${REQUEST_STATUS} AS status,
    count(f.id)::int AS file_count,
    coalesce(sum(f.size), 0)::bigint AS total_size
  FROM file_requests r
  JOIN folders d ON d.id = r.folder_id
  LEFT JOIN files f ON f.request_id = r.id AND f.trashed_at IS NULL
  WHERE r.owner_id = $1`;

const title = z
  .string("Title is required")
  .trim()
  .min(1, "Title is required")
  .max(100, "Title is too long");

const message = z
  .string()
  .trim()
  .max(1000, "Message is too long")
  .nullable()
  .transform((text) => text || null);

const deadline = z.iso
  .datetime({ offset: true, error: "Invalid deadline" })
  .refine(
    (date) => new Date(date) > new Date(),
    "Deadline must be in the future",
  )
  .nullable();

const createBody = z.object({
  title,
  message: message.default(null),
  expires_at: deadline.default(null),
  // null makes a new folder with the name of the request
  folder_id: z.uuid("Invalid folder").nullable().default(null),
});

// Only the fields that are sent are changed
const updateBody = z
  .object({ title, message, expires_at: deadline, is_closed: z.boolean() })
  .partial();

const getRequest = async (userId, id) => {
  const { rows } = await query(
    `${SELECT_REQUESTS} AND r.id = $2 GROUP BY r.id, d.id`,
    [userId, id],
  );
  if (rows.length === 0) throw notFound("File request");
  return rows[0];
};

const countOpen = async (db, userId) => {
  const { rows } = await db.query(
    `SELECT count(*)::int AS open
     FROM file_requests r JOIN folders d ON d.id = r.folder_id
     WHERE r.owner_id = $1 AND ${REQUEST_STATUS} = 'open'`,
    [userId],
  );
  return rows[0].open;
};

// Run after a change: throwing undoes it
const checkOpenLimit = async (db, userId) => {
  const { requests } = await getLimits(db, userId);
  if ((await countOpen(db, userId)) > requests) {
    throw new HttpError(
      403,
      `Your plan allows ${requests} open file requests. Close one first.`,
    );
  }
};

export const requestsRouter = Router();

requestsRouter.get("/", async (req, res) => {
  const { rows } = await query(
    `${SELECT_REQUESTS} GROUP BY r.id, d.id ORDER BY r.created_at DESC`,
    [req.userId],
  );
  res.json({ requests: rows });
});

const createFolder = async (db, userId, name) => {
  const { rows } = await db.query(
    "INSERT INTO folders (owner_id, name) VALUES ($1, $2) RETURNING id",
    [userId, name],
  );
  return rows[0].id;
};

requestsRouter.post("/", validate({ body: createBody }), async (req, res) => {
  const { title, message, expires_at, folder_id } = req.valid.body;
  const id = await withUserLock(req.userId, async (db) => {
    await checkFolder(db, req.userId, folder_id);
    const folderId = folder_id ?? (await createFolder(db, req.userId, title));
    const { rows } = await db.query(
      `INSERT INTO file_requests
         (owner_id, folder_id, token, title, message, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        req.userId,
        folderId,
        randomBytes(24).toString("base64url"),
        title,
        message,
        expires_at,
      ],
    );
    await checkOpenLimit(db, req.userId);
    return rows[0].id;
  });
  res.status(201).json({ request: await getRequest(req.userId, id) });
});

requestsRouter.patch(
  "/:id",
  validate({ params: idParams, body: updateBody }),
  async (req, res) => {
    const { id } = req.valid.params;
    const { title, message, expires_at, is_closed } = req.valid.body;
    await withUserLock(req.userId, async (db) => {
      const openBefore = await countOpen(db, req.userId);
      await db.query(
        `UPDATE file_requests SET
           title = coalesce($3, title),
           message = CASE WHEN $4 THEN $5 ELSE message END,
           expires_at = CASE WHEN $6 THEN $7::timestamptz ELSE expires_at END,
           closed_at = CASE $8::boolean
             WHEN true THEN coalesce(closed_at, now())
             WHEN false THEN NULL
             ELSE closed_at
           END,
           updated_at = now()
         WHERE id = $1 AND owner_id = $2`,
        [
          id,
          req.userId,
          title,
          message !== undefined,
          message,
          expires_at !== undefined,
          expires_at,
          is_closed,
        ],
      );
      // Reopening counts like a new request; other edits are always allowed
      if ((await countOpen(db, req.userId)) > openBefore) {
        await checkOpenLimit(db, req.userId);
      }
    });
    res.json({ request: await getRequest(req.userId, id) });
  },
);

// The folder and the received files stay
requestsRouter.delete(
  "/:id",
  validate({ params: idParams }),
  async (req, res) => {
    const { rowCount } = await query(
      "DELETE FROM file_requests WHERE id = $1 AND owner_id = $2",
      [req.valid.params.id, req.userId],
    );
    if (rowCount === 0) throw notFound("File request");
    res.json({ message: "File request deleted" });
  },
);
