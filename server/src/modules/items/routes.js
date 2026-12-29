import express, { Router } from "express";
import { z } from "zod";
import { withUserLock } from "../../db/pool.js";
import { purgeInBackground } from "../../jobs/cleanup.js";
import { HttpError } from "../../lib/errors.js";
import { zipLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { folderRef } from "../folders/folders.js";
import {
  deleteItems,
  moveItems,
  restoreItems,
  selection,
  trashItems,
} from "./items.js";
import { planZip, sendZip } from "./zip.js";

export const itemsRouter = Router();

itemsRouter.post("/trash", validate({ body: selection }), async (req, res) => {
  await withUserLock(req.userId, (db) =>
    trashItems(db, req.userId, req.valid.body),
  );
  res.json({ message: "Moved to trash" });
});

itemsRouter.post(
  "/restore",
  validate({ body: selection }),
  async (req, res) => {
    await withUserLock(req.userId, (db) =>
      restoreItems(db, req.userId, req.valid.body),
    );
    res.json({ message: "Restored" });
  },
);

itemsRouter.post("/delete", validate({ body: selection }), async (req, res) => {
  await withUserLock(req.userId, (db) =>
    deleteItems(db, req.userId, req.valid.body),
  );
  purgeInBackground();
  res.json({ message: "Permanently deleted" });
});

itemsRouter.post(
  "/move",
  validate({ body: z.object({ items: selection, target_folder: folderRef }) }),
  async (req, res) => {
    const { items, target_folder } = req.valid.body;
    await withUserLock(req.userId, (db) =>
      moveItems(db, req.userId, items, target_folder),
    );
    res.json({ message: "Moved" });
  },
);

// Asked first, because the browser can't show an error of the download itself
itemsRouter.post(
  "/zip/check",
  validate({ body: selection }),
  async (req, res) => {
    const { name, size, files } = await planZip(req.userId, req.valid.body);
    res.json({ name, size, file_count: files.length });
  },
);

const parseItems = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Invalid selection");
  }
};

const sendSelectedZip = async (req, res, text) => {
  const items = selection.parse(parseItems(text));
  await sendZip(res, await planZip(req.userId, items));
};

// A normal form, so that the browser saves the ZIP straight to disk
itemsRouter.post(
  "/zip",
  zipLimiter,
  express.urlencoded({ extended: false, limit: "200kb" }),
  (req, res) => sendSelectedZip(req, res, req.body?.items),
);

// The phone app's downloader can only open an address
itemsRouter.get("/zip", zipLimiter, (req, res) =>
  sendSelectedZip(req, res, req.query.items),
);
