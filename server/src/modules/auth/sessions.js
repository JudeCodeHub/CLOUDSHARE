import { createHash, randomBytes } from "node:crypto";
import { env, isProduction } from "../../config/env.js";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";

const COOKIE_NAME = "cloudshare_session";
const LIFETIME_MS = env.SESSION_DAYS * 24 * 60 * 60 * 1000;

// Hidden from JavaScript, and not sent with changes made from other sites
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
};

export const hashToken = (token) => createHash("sha256").update(token).digest();

export const startSession = async (res, userId) => {
  const token = randomBytes(32).toString("base64url");
  await query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [hashToken(token), userId, new Date(Date.now() + LIFETIME_MS)],
  );
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: LIFETIME_MS });
};

export const endSession = async (req, res) => {
  const token = req.cookies[COOKIE_NAME];
  if (token) {
    await query("DELETE FROM sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
  }
  res.clearCookie(COOKIE_NAME, cookieOptions);
};

export const endOtherSessions = (req) =>
  query("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [
    req.userId,
    hashToken(req.cookies[COOKIE_NAME]),
  ]);

// Lets the request through only with a valid session, and sets req.userId
export const requireAuth = async (req, _res, next) => {
  const token = req.cookies[COOKIE_NAME];
  const { rows } = token
    ? await query(
        `SELECT user_id FROM sessions
         WHERE token_hash = $1 AND expires_at > now()`,
        [hashToken(token)],
      )
    : { rows: [] };
  if (rows.length === 0) throw new HttpError(401, "Please log in");
  req.userId = rows[0].user_id;
  next();
};
