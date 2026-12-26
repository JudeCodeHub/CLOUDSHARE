import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { notFound } from "../../lib/errors.js";
import { authLimiter } from "../../middleware/security.js";
import { idParams, validate } from "../../middleware/validate.js";
import { deleteAccount, getStorageDetails, getUsage } from "./account.js";
import { getProfile, personName } from "./profile.js";
import {
  endOtherSession,
  endOtherSessions,
  endSession,
  listSessions,
  requireAuth,
} from "./sessions.js";

export const accountRouter = Router();

accountRouter.patch(
  "/profile",
  requireAuth,
  validate({ body: z.object({ name: personName }) }),
  async (req, res) => {
    await query(
      "UPDATE users SET name = $2, updated_at = now() WHERE id = $1",
      [req.userId, req.valid.body.name],
    );
    res.json({ user: await getProfile(req.userId) });
  },
);

accountRouter.get("/storage", requireAuth, async (req, res) => {
  res.json(await getStorageDetails(req.userId));
});

accountRouter.get("/usage", requireAuth, async (req, res) => {
  res.json(await getUsage(req.userId));
});

accountRouter.get("/sessions", requireAuth, async (req, res) => {
  res.json({ sessions: await listSessions(req) });
});

accountRouter.delete("/sessions", requireAuth, async (req, res) => {
  await endOtherSessions(req);
  res.json({ message: "Other devices were logged out" });
});

accountRouter.delete(
  "/sessions/:id",
  requireAuth,
  validate({ params: idParams }),
  async (req, res) => {
    const { rowCount } = await endOtherSession(req, req.valid.params.id);
    if (rowCount === 0) throw notFound("Device");
    res.json({ message: "Device logged out" });
  },
);

// Not DELETE, because the password belongs in a body
accountRouter.post(
  "/delete-account",
  authLimiter,
  requireAuth,
  validate({
    body: z.object({
      password: z.string().optional(),
      email: z.string().optional(),
    }),
  }),
  async (req, res) => {
    await deleteAccount(req.userId, req.valid.body);
    await endSession(req, res);
    res.json({ message: "Account deleted" });
  },
);
