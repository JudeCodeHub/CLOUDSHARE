import cookieParser from "cookie-parser";
import express from "express";
import path from "node:path";
import { env, features } from "./config/env.js";
import { query } from "./db/pool.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { allowClient, securityHeaders } from "./middleware/security.js";
import { assistantRouter } from "./modules/assistant/routes.js";
import { accountRouter } from "./modules/auth/accountRoutes.js";
import { avatarRouter } from "./modules/auth/avatarRoutes.js";
import { googleRouter } from "./modules/auth/googleRoutes.js";
import { resetRouter } from "./modules/auth/resetRoutes.js";
import { authRouter } from "./modules/auth/routes.js";
import { requireAuth } from "./modules/auth/sessions.js";
import { billingRouter, stripeWebhook } from "./modules/billing/routes.js";
import { filesRouter } from "./modules/files/routes.js";
import { uploadRouter } from "./modules/files/upload.js";
import { foldersRouter } from "./modules/folders/routes.js";
import { itemsRouter } from "./modules/items/routes.js";
import { publicRequestsRouter } from "./modules/requests/publicRoutes.js";
import { requestsRouter } from "./modules/requests/routes.js";
import { publicSharesRouter } from "./modules/shares/publicRoutes.js";
import { sharesRouter } from "./modules/shares/routes.js";
import { trashRouter } from "./modules/trash/routes.js";
import { announceChanges } from "./realtime/socket.js";

export const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.use(securityHeaders, allowClient);
// Before express.json, which would change the signed body
app.post("/api/billing/webhook", stripeWebhook);
app.use(express.json(), cookieParser());
// Responses are private to the user, so nothing may cache them
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", async (_req, res) => {
  await query("SELECT 1");
  res.json({ status: "ok" });
});
app.get("/api/features", (_req, res) =>
  res.json({
    ...features,
    // Not a secret; the phone app needs it for Google login
    ...(features.google_login && { google_client_id: env.GOOGLE_CLIENT_ID }),
  }),
);
app.use(
  "/api/auth",
  authRouter,
  resetRouter,
  googleRouter,
  avatarRouter,
  accountRouter,
);
app.use("/api/shares", publicSharesRouter);
app.use("/api/requests", publicRequestsRouter);

// Everything below needs a logged-in user
app.use("/api", requireAuth, announceChanges);
app.use("/api/folders", foldersRouter);
app.use("/api/files", uploadRouter, filesRouter);
app.use("/api/items", itemsRouter);
app.use("/api/assistant", assistantRouter);
app.use("/api/billing", billingRouter);
app.use("/api/shares", sharesRouter);
app.use("/api/requests", requestsRouter);
app.use("/api", trashRouter);

if (env.CLIENT_DIST) {
  const clientDist = path.resolve(env.CLIENT_DIST);
  // Vite puts a hash in these file names, so they never change
  app.use(
    "/assets",
    express.static(path.join(clientDist, "assets"), {
      immutable: true,
      maxAge: "1y",
      fallthrough: false,
    }),
  );
  app.use(express.static(clientDist));
  // Every other page is a route inside the React app
  app.get(/^\/(?!api(\/|$))/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use(notFoundHandler);
app.use(errorHandler);
