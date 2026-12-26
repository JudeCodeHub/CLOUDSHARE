import { Router } from "express";
import multer from "multer";
import { HttpError } from "../../lib/errors.js";
import { avatarLimiter } from "../../middleware/security.js";
import { removeAvatar, uploadAvatar } from "./avatars.js";
import { getProfile } from "./profile.js";
import { requireAuth } from "./sessions.js";

const MAX_MB = 10;

const parse = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fileSize: MAX_MB * 1024 * 1024, fields: 0 },
}).single("avatar");

const receivePicture = (req, res, next) =>
  parse(req, res, (error) => {
    if (error?.code === "LIMIT_FILE_SIZE") {
      return next(
        new HttpError(413, `The picture can be at most ${MAX_MB} MB`),
      );
    }
    if (error instanceof multer.MulterError) {
      return next(new HttpError(400, "Invalid upload"));
    }
    if (!error && !req.file) {
      return next(new HttpError(400, "Choose a picture to upload"));
    }
    next(error);
  });

export const avatarRouter = Router();

avatarRouter.post(
  "/avatar",
  avatarLimiter,
  requireAuth,
  receivePicture,
  async (req, res) => {
    await uploadAvatar(req.userId, req.file.buffer);
    res.json({ user: await getProfile(req.userId) });
  },
);

avatarRouter.delete("/avatar", requireAuth, async (req, res) => {
  await removeAvatar(req.userId);
  res.json({ user: await getProfile(req.userId) });
});
