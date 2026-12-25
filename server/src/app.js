import cookieParser from "cookie-parser";
import express from "express";
import { env } from "./config/env.js";
import { query } from "./db/pool.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { allowClient, securityHeaders } from "./middleware/security.js";
import { authRouter } from "./modules/auth/routes.js";
import { requireAuth } from "./modules/auth/sessions.js";
import { filesRouter } from "./modules/files/routes.js";
import { uploadRouter } from "./modules/files/upload.js";
import { foldersRouter } from "./modules/folders/routes.js";
import { publicSharesRouter } from "./modules/shares/publicRoutes.js";
import { sharesRouter } from "./modules/shares/routes.js";
import { trashRouter } from "./modules/trash/routes.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.use(securityHeaders, allowClient, express.json(), cookieParser());
// Responses are private to the user, so nothing may cache them
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", async (_req, res) => {
  await query("SELECT 1");
  res.json({ status: "ok" });
});
app.use("/api/auth", authRouter);
app.use("/api/shares", publicSharesRouter);

// Everything below needs a logged-in user
app.use("/api", requireAuth);
app.use("/api/folders", foldersRouter);
app.use("/api/files", uploadRouter, filesRouter);
app.use("/api/shares", sharesRouter);
app.use("/api", trashRouter);

app.use(notFoundHandler);
app.use(errorHandler);
