import { createHmac, timingSafeEqual } from "node:crypto";
import { isProduction } from "../../config/env.js";

const COOKIE_NAME = "cloudshare_unlock";
const LIFETIME_MS = 60 * 60 * 1000;

// Signed with the password hash, so a new password ends earlier unlocks
const sign = (share, expiresAt) =>
  createHmac("sha256", share.password_hash)
    .update(`${share.id}.${expiresAt}`)
    .digest("base64url");

// The path limits the cookie to this one link
export const unlockShare = (res, share) => {
  const expiresAt = Date.now() + LIFETIME_MS;
  res.cookie(COOKIE_NAME, `${expiresAt}.${sign(share, expiresAt)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    path: `/api/shares/access/${share.token}`,
    maxAge: LIFETIME_MS,
  });
};

export const isLocked = (req, share) => {
  if (!share.password_hash) return false;
  const [expiresAt, signature = ""] = (req.cookies[COOKIE_NAME] ?? "").split(
    ".",
  );
  if (!(Number(expiresAt) > Date.now())) return true;
  const expected = Buffer.from(sign(share, expiresAt));
  const received = Buffer.from(signature);
  return (
    expected.length !== received.length || !timingSafeEqual(expected, received)
  );
};
