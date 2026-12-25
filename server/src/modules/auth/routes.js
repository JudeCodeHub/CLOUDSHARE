import { Router } from "express";
import { z } from "zod";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { authLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { hashPassword, verifyPassword } from "./passwords.js";
import { endSession, requireAuth, startSession } from "./sessions.js";

const email = z.string("Email is required").trim().pipe(z.email("Enter a valid email address").max(254));

const registerBody = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(100, "Name is too long"),
  email,
  password: z
    .string("Password is required")
    .min(8, "Password must be at least 8 characters")
    // bcrypt ignores everything after 72 bytes
    .refine((p) => Buffer.byteLength(p) <= 72, "Password is too long"),
});

const loginBody = z.object({
  email,
  password: z.string("Password is required").min(1, "Password is required"),
});

const getProfile = async (userId) => {
  const { rows } = await query(
    `SELECT id, name, email, storage_limit, created_at,
       (SELECT coalesce(sum(size), 0)::bigint FROM files
        WHERE owner_id = users.id) AS storage_used
     FROM users WHERE id = $1`,
    [userId],
  );
  return rows[0];
};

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
