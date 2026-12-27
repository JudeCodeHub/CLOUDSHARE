import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { query, withUserLock } from "../../db/pool.js";
import { runFileJobs } from "../../jobs/fileJobs.js";
import { HttpError } from "../../lib/errors.js";
import { checkFolder, folderRef } from "../folders/folders.js";
import { getLimits } from "../plans/plans.js";
import { getFreeSpace, toFiles } from "./files.js";
import { createReceiver, insertFiles, totalSize } from "./receive.js";

const FULL_MESSAGE = "Not enough storage space for this upload";

const receive = createReceiver({ maxFiles: 100 });

const uploadBody = z.object({ folder_id: folderRef.default(null) });

export const uploadRouter = Router();

uploadRouter.post("/upload", async (req, res) => {
  const ownerId = req.userId;
  const freeSpace = await getFreeSpace({ query }, ownerId);
  const { fileSizeMb } = await getLimits({ query }, ownerId);
  const files = await receive(
    req,
    res,
    {
      ownerId,
      freeSpace,
      fullMessage: FULL_MESSAGE,
      maxFileSizeMb: Math.min(fileSizeMb, env.MAX_FILE_SIZE_MB),
    },
    (uploaded) => {
      const { folder_id } = uploadBody.parse(req.body);
      return withUserLock(ownerId, async (db) => {
        await checkFolder(db, ownerId, folder_id);
        // Checked again: another upload may have finished in the meantime
        if (totalSize(uploaded) > (await getFreeSpace(db, ownerId))) {
          throw new HttpError(413, FULL_MESSAGE);
        }
        return insertFiles(db, { ownerId, folderId: folder_id }, uploaded);
      });
    },
  );
  runFileJobs();
  res.status(201).json({ files: await toFiles(files) });
});
