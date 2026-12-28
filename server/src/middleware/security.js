import cors from "cors";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { env } from "../config/env.js";
import { storageOrigin } from "../storage/s3.js";

const fromStorage = ["'self'", storageOrigin];

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      // File previews load straight from storage
      "img-src": [...fromStorage, "data:"],
      "media-src": fromStorage,
      // Stripe's card fields
      "script-src": ["'self'", "https://js.stripe.com"],
      "connect-src": ["'self'", "https://api.stripe.com"],
      "frame-src": [
        ...fromStorage,
        "https://js.stripe.com",
        "https://hooks.stripe.com",
      ],
      // Would break local storage, which has no HTTPS
      "upgrade-insecure-requests": null,
    },
  },
});

export const allowClient = cors({ origin: env.CLIENT_URL, credentials: true });

const limiter = (options) =>
  rateLimit({
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please try again later." },
    ...options,
  });

// Slows down password guessing. Successful logins do not count.
export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  skipSuccessfulRequests: true,
});

// Counts every attempt, because each one can send an email
export const emailLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
});

// Each attempt makes the server ask Google
export const googleLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});

// Each picture has to be resized
export const avatarLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
});

// A ZIP passes through the server, unlike other downloads
export const zipLimiter = limiter({ windowMs: 15 * 60 * 1000, limit: 60 });

// Per user, because everyone shares the limits of one Groq key
export const assistantLimiter = limiter({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  message: { error: "You asked a lot of questions. Please try again later." },
});

// Each request calls Stripe
export const billingLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  keyGenerator: (req) => req.userId,
});

// Slows down guessing the password of a share link
export const unlockLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: env.AUTH_RATE_LIMIT,
  skipSuccessfulRequests: true,
});

export const publicShareLimiter = limiter({ windowMs: 60 * 1000, limit: 120 });

// High enough for a whole class sharing one school network
export const requestUploadLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  limit: 100,
});
