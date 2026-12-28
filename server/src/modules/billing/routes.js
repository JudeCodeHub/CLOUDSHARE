import express, { Router } from "express";
import { z } from "zod";
import { env, features } from "../../config/env.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { billingLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { getProfile } from "../auth/profile.js";
import {
  openPortal,
  startCheckout,
  syncCustomer,
  syncPlan,
} from "./billing.js";
import { stripe } from "./stripe.js";

const plan = z.enum(["standard", "pro"], "Choose a plan");
const period = z.enum(["monthly", "yearly"], "Choose how to pay");

export const billingRouter = Router();

billingRouter.use((_req, _res, next) => {
  if (!features.billing) throw new HttpError(404, "Not found");
  next();
}, billingLimiter);

billingRouter.post(
  "/checkout",
  validate({ body: z.object({ plan, period }) }),
  async (req, res) => {
    res.json({ url: await startCheckout(req.userId, req.valid.body) });
  },
);

billingRouter.post(
  "/portal",
  validate({
    body: z.object({
      plan: plan.optional(),
      period: period.default("monthly"),
    }),
  }),
  async (req, res) => {
    res.json({ url: await openPortal(req.userId, req.valid.body) });
  },
);

billingRouter.post("/sync", async (req, res) => {
  await syncPlan(req.userId);
  res.json({ user: await getProfile(req.userId) });
});

// Stripe calls this itself, and signs the exact bytes it sends
export const stripeWebhook = [
  express.raw({ type: "application/json" }),
  async (req, res) => {
    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) throw notFound("Webhook");
    let event;
    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        req.get("stripe-signature"),
        env.STRIPE_WEBHOOK_SECRET,
      );
    } catch {
      throw new HttpError(400, "Invalid signature");
    }
    if (/^(checkout\.session|customer\.subscription)\./.test(event.type)) {
      await syncCustomer(event.data.object.customer);
    }
    res.json({ received: true });
  },
];
