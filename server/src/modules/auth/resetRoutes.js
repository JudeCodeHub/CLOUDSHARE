import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { env, features } from "../../config/env.js";
import { query, withTransaction } from "../../db/pool.js";
import { sendEmail } from "../../lib/email.js";
import { HttpError } from "../../lib/errors.js";
import { emailLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { emailSchema, hashPassword, passwordSchema } from "./passwords.js";
import { hashToken } from "./sessions.js";

const sendResetLink = async (email) => {
  const token = randomBytes(32).toString("base64url");
  // Does nothing for an unknown email, or if a link was sent in the last minute
  const { rows } = await query(
    `INSERT INTO password_resets AS r (user_id, token_hash, expires_at)
     SELECT id, $2, now() + interval '1 hour' FROM users
     WHERE lower(email) = lower($1)
     ON CONFLICT (user_id) DO UPDATE
       SET token_hash = excluded.token_hash, expires_at = excluded.expires_at,
         created_at = now()
       WHERE r.created_at < now() - interval '1 minute'
     RETURNING (SELECT u.email FROM users u WHERE u.id = r.user_id) AS email`,
    [email, hashToken(token)],
  );
  if (rows.length === 0) return;

  // Browsers never send the part after # to a server, so it stays out of logs
  const link = `${env.CLIENT_URL}/reset-password#${token}`;
  await sendEmail({
    to: rows[0].email,
    subject: "Reset your CloudShare password",
    text:
      `Open this link to choose a new password:\n\n${link}\n\n` +
      "It works once, for one hour. If you didn't ask for this, you can ignore " +
      "this email. Your password stays the same.",
  });
};

export const resetRouter = Router();

resetRouter.post(
  "/forgot-password",
  emailLimiter,
  validate({ body: z.object({ email: emailSchema }) }),
  (req, res) => {
    if (!features.password_reset) {
      throw new HttpError(503, "Password reset is not available");
    }
    // Not awaited: the answer and its timing must not reveal who has an account
    sendResetLink(req.valid.body.email).catch((error) =>
      console.error("Could not send a reset link:", error),
    );
    res.json({ message: "If this email has an account, a link is on its way" });
  },
);

resetRouter.post(
  "/reset-password",
  emailLimiter,
  validate({
    body: z.object({
      token: z.string("Invalid link").max(100, "Invalid link"),
      password: passwordSchema(8),
    }),
  }),
  async (req, res) => {
    const { token, password } = req.valid.body;
    await withTransaction(async (db) => {
      // Deleting the row first means that the link can only be used once
      const { rows } = await db.query(
        `DELETE FROM password_resets WHERE token_hash = $1 AND expires_at > now()
         RETURNING user_id`,
        [hashToken(token)],
      );
      if (rows.length === 0) {
        throw new HttpError(400, "This link has expired or was already used");
      }
      const userId = rows[0].user_id;
      await db.query(
        "UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1",
        [userId, await hashPassword(password)],
      );
      await db.query("DELETE FROM sessions WHERE user_id = $1", [userId]);
    });
    res.json({ message: "Password changed" });
  },
);
