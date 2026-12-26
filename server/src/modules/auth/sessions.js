import { createHash, randomBytes } from "node:crypto";
import { env, isProduction } from "../../config/env.js";
import { query } from "../../db/pool.js";
import { describeDevice, isPhoneOrTablet } from "../../lib/device.js";
import { HttpError } from "../../lib/errors.js";

const COOKIE_NAME = "cloudshare_session";
const MAX_USER_AGENT = 500;
const LIFETIME_MS = env.SESSION_DAYS * 24 * 60 * 60 * 1000;

// Hidden from JavaScript, and not sent with changes made from other sites
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/",
};

export const hashToken = (token) => createHash("sha256").update(token).digest();

const getUserAgent = (req) =>
  req.get("user-agent")?.slice(0, MAX_USER_AGENT) ?? null;

export const startSession = async (req, res, userId) => {
  const token = randomBytes(32).toString("base64url");
  await query(
    `INSERT INTO sessions (token_hash, user_id, expires_at, user_agent)
     VALUES ($1, $2, $3, $4)`,
    [
      hashToken(token),
      userId,
      new Date(Date.now() + LIFETIME_MS),
      getUserAgent(req),
    ],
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

// Not for the current session, which ends by logging out
export const endOtherSession = (req, id) =>
  query(
    "DELETE FROM sessions WHERE id = $1 AND user_id = $2 AND token_hash <> $3",
    [id, req.userId, hashToken(req.cookies[COOKIE_NAME])],
  );

// Where the user is logged in, with the current session first
export const listSessions = async (req) => {
  const { rows } = await query(
    `SELECT id, user_agent, created_at, token_hash = $2 AS is_current
     FROM sessions WHERE user_id = $1 AND expires_at > now()
     ORDER BY is_current DESC, created_at DESC`,
    [req.userId, hashToken(req.cookies[COOKIE_NAME])],
  );
  return rows.map(({ user_agent, ...session }) => {
    const userAgent = session.is_current ? getUserAgent(req) : user_agent;
    return {
      ...session,
      device: describeDevice(userAgent),
      is_mobile: isPhoneOrTablet(userAgent),
    };
  });
};

export const getSessionToken = (req) => req.cookies[COOKIE_NAME];

// The id of the user that a session belongs to, or undefined
export const findSessionUser = async (token) => {
  if (!token) return undefined;
  const { rows } = await query(
    `SELECT user_id FROM sessions
     WHERE token_hash = $1 AND expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0]?.user_id;
};

// Lets the request through only with a valid session, and sets req.userId
export const requireAuth = async (req, _res, next) => {
  const userId = await findSessionUser(getSessionToken(req));
  if (!userId) throw new HttpError(401, "Please log in");
  req.userId = userId;
  next();
};
