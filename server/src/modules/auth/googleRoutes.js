import { randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { env, features, isProduction } from "../../config/env.js";
import { withTransaction } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { googleLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { addGoogleAvatar } from "./avatars.js";
import { fetchGoogleProfile, getLoginUrl, verifyIdToken } from "./google.js";
import { getProfile } from "./profile.js";
import { startSession } from "./sessions.js";

const COOKIE_NAME = "cloudshare_google";
const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: isProduction,
  path: "/api/auth/google",
};

const loginPage = (result) =>
  new URL(`/login?google=${result}`, env.CLIENT_URL).href;

// Only pages of this app, so a link can't send people to another site
const getSafePage = (page) => {
  const home = new URL("/", env.CLIENT_URL);
  if (typeof page !== "string" || !URL.canParse(page, home)) return home.href;
  const url = new URL(page, home);
  return url.origin === home.origin ? url.href : home.href;
};

// Google only vouches for the current owner of Gmail and Workspace addresses
const ownsEmail = (profile) =>
  /@gmail\.com$/i.test(profile.email) || !!profile.hd;

const findOrCreateUser = (profile) =>
  withTransaction(async (db) => {
    const known = await db.query("SELECT id FROM users WHERE google_id = $1", [
      profile.sub,
    ]);
    if (known.rows.length > 0) return { id: known.rows[0].id };

    const created = await db.query(
      `INSERT INTO users (name, email, google_id) VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING RETURNING id`,
      [
        (profile.name?.trim() || profile.email).slice(0, 100),
        profile.email,
        profile.sub,
      ],
    );
    if (created.rows.length > 0) return { id: created.rows[0].id };

    if (!ownsEmail(profile)) return { problem: "use_password" };
    // Emails aren't checked at sign up, so a stranger may have set this password
    const linked = await db.query(
      `UPDATE users SET google_id = $2, password_hash = NULL, updated_at = now()
       WHERE lower(email) = lower($1) AND google_id IS NULL RETURNING id`,
      [profile.email, profile.sub],
    );
    if (linked.rows.length === 0) return { problem: "failed" };
    const { id } = linked.rows[0];
    await db.query("DELETE FROM sessions WHERE user_id = $1", [id]);
    await db.query("DELETE FROM password_resets WHERE user_id = $1", [id]);
    return { id, isLinked: true };
  });

const mobileBody = z.object({
  id_token: z.string("Google login failed").max(4096, "Google login failed"),
});

// Never 401 here: to the apps that means that a session has ended
const refusals = {
  use_password: [
    409,
    "An account with this email already exists. Log in with your password.",
  ],
  failed: [400, "Google login failed"],
};

export const googleRouter = Router();

googleRouter.get("/google", (req, res) => {
  if (!features.google_login) {
    throw new HttpError(503, "Google login is not available");
  }
  const login = {
    state: randomBytes(32).toString("base64url"),
    verifier: randomBytes(32).toString("base64url"),
    page: getSafePage(req.query.from),
  };
  res.cookie(COOKIE_NAME, JSON.stringify(login), {
    ...cookieOptions,
    maxAge: 10 * 60 * 1000,
  });
  res.redirect(getLoginUrl(login));
});

const readLogin = (req) => {
  try {
    return JSON.parse(req.cookies[COOKIE_NAME]);
  } catch {
    return null;
  }
};

// Google sends the browser back here
googleRouter.get("/google/callback", googleLimiter, async (req, res) => {
  const login = readLogin(req);
  res.clearCookie(COOKIE_NAME, cookieOptions);
  const { state, code, error } = req.query;
  if (error === "access_denied") return res.redirect(loginPage("cancelled"));
  // The state proves that this login was started in the same browser
  if (
    !features.google_login ||
    !login?.state ||
    login.state !== state ||
    typeof code !== "string"
  ) {
    return res.redirect(loginPage("failed"));
  }
  try {
    const profile = await fetchGoogleProfile(code, login.verifier);
    const user = await findOrCreateUser(profile);
    if (user.problem) return res.redirect(loginPage(user.problem));
    await addGoogleAvatar(user.id, profile.picture);
    await startSession(req, res, user.id);
    res.redirect(user.isLinked ? loginPage("linked") : getSafePage(login.page));
  } catch (err) {
    console.error("Google login failed:", err);
    res.redirect(loginPage("failed"));
  }
});

// The phone app signs in with Google itself and sends the ID token
googleRouter.post(
  "/google/mobile",
  googleLimiter,
  validate({ body: mobileBody }),
  async (req, res) => {
    if (!features.google_login) {
      throw new HttpError(503, "Google login is not available");
    }
    let profile;
    try {
      profile = await verifyIdToken(req.valid.body.id_token);
    } catch (err) {
      console.error("Google login failed:", err.message);
      throw new HttpError(...refusals.failed);
    }
    const user = await findOrCreateUser(profile);
    if (user.problem) throw new HttpError(...refusals[user.problem]);
    await addGoogleAvatar(user.id, profile.picture);
    await startSession(req, res, user.id);
    // Linked means that the old password was removed
    res.json({ user: await getProfile(user.id), linked: !!user.isLinked });
  },
);
