import cors from "cors";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { env } from "../config/env.js";

export const securityHeaders = helmet();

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

export const publicShareLimiter = limiter({ windowMs: 60 * 1000, limit: 120 });
