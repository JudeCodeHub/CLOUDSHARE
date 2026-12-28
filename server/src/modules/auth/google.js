import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { env } from "../../config/env.js";

// Must be the same address as in the Google Cloud Console
const redirectUri = new URL("/api/auth/google/callback", env.CLIENT_URL).href;

// Google's public keys; fetched when needed, then kept for a while
const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

const profileSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.literal(env.GOOGLE_CLIENT_ID ?? ""),
  sub: z.string().min(1),
  email: z.email().max(254),
  email_verified: z.literal(true),
  name: z.string().optional(),
  picture: z.string().optional(),
  // Only set for Google Workspace accounts
  hd: z.string().optional(),
});

export const getLoginUrl = ({ state, verifier }) => {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return url.href;
};

export const fetchGoogleProfile = async (code, verifier) => {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Google refused the login: ${data.error}`);
  // The token comes straight from Google over HTTPS, so its signature needs no check
  const payload = Buffer.from(data.id_token.split(".")[1], "base64url");
  return profileSchema.parse(JSON.parse(payload));
};

// This token comes from a phone, so it is only trusted if Google signed it
export const verifyIdToken = async (idToken) => {
  const { payload } = await jwtVerify(idToken, googleKeys, {
    algorithms: ["RS256"],
    audience: env.GOOGLE_CLIENT_ID,
    requiredClaims: ["exp"],
  });
  return profileSchema.parse(payload);
};
