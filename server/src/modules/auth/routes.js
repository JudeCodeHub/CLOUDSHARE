import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { authLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import {
  emailSchema,
  hashPassword,
  passwordSchema,
  verifyPassword,
} from "./passwords.js";
import { getProfile } from "./profile.js";
import {
  endOtherSessions,
  endSession,
  requireAuth,
  startSession,
} from "./sessions.js";

const newPassword = passwordSchema(8);

const registerBody = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(100, "Name is too long"),
  email: emailSchema,
  password: newPassword,
});

const loginBody = z.object({
  email: emailSchema,
  password: z.string("Password is required").min(1, "Password is required"),
});

const passwordBody = z.object({
  // Left out by people who only used Google so far
  current_password: z.string().optional(),
  new_password: newPassword,
});

export const authRouter = Router();

authRouter.post(
  "/register",
  authLimiter,
  validate({ body: registerBody }),
  async (req, res) => {
    const { name, email, password } = req.valid.body;
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING RETURNING id`,
      [name, email, await hashPassword(password)],
    );
    if (rows.length === 0) {
      throw new HttpError(409, "An account with this email already exists");
    }
    await startSession(res, rows[0].id);
    res.status(201).json({ user: await getProfile(rows[0].id) });
  },
);

authRouter.post(
  "/login",
  authLimiter,
  validate({ body: loginBody }),
  async (req, res) => {
    const { email, password } = req.valid.body;
    const { rows } = await query(
      "SELECT id, password_hash FROM users WHERE lower(email) = lower($1)",
      [email],
    );
    if (!(await verifyPassword(password, rows[0]?.password_hash))) {
      throw new HttpError(401, "Incorrect email or password");
    }
    await startSession(res, rows[0].id);
    res.json({ user: await getProfile(rows[0].id) });
  },
);

authRouter.post("/logout", async (req, res) => {
  await endSession(req, res);
  res.json({ message: "Logged out" });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  res.json({ user: await getProfile(req.userId) });
});

authRouter.post(
  "/password",
  authLimiter,
  requireAuth,
  validate({ body: passwordBody }),
  async (req, res) => {
    const { current_password, new_password } = req.valid.body;
    const { rows } = await query(
      "SELECT password_hash FROM users WHERE id = $1",
      [req.userId],
    );
    const { password_hash } = rows[0];
    if (password_hash && !current_password) {
      throw new HttpError(400, "Current password is required");
    }
    // Not 401, which would mean that the session has ended
    if (
      password_hash &&
      !(await verifyPassword(current_password, password_hash))
    ) {
      throw new HttpError(400, "Current password is incorrect");
    }
    await query(
      "UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1",
      [req.userId, await hashPassword(new_password)],
    );
    // A reset link that is still in someone's inbox stops working too
    await query("DELETE FROM password_resets WHERE user_id = $1", [req.userId]);
    // Logs out anyone else who knew the old password
    await endOtherSessions(req);
    res.json({ message: "Password changed" });
  },
);
