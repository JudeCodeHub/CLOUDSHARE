import express, { Router } from "express";
import { z } from "zod";
import { env, features } from "../../config/env.js";
import { HttpError, notFound } from "../../lib/errors.js";
import { billingLimiter } from "../../middleware/security.js";
import { validate } from "../../middleware/validate.js";
import { getProfile } from "../auth/profile.js";
import { startCheckout, syncCustomer, syncPlan } from "./billing.js";
import {
  applyNewCard,
  cancelPlan,
  changePlan,
  getBilling,
  previewChange,
  startCardChange,
} from "./manage.js";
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

billingRouter.get("/", async (req, res) => {
  res.json(await getBilling(req.userId));
});

billingRouter.post("/card", async (req, res) => {
  res.json({ client_secret: await startCardChange(req.userId) });
});

billingRouter.post(
  "/card/apply",
  validate({ body: z.object({ setup_intent: z.string().min(1).max(200) }) }),
  async (req, res) => {
    await applyNewCard(req.userId, req.valid.body.setup_intent);
    res.json({ message: "Your card was changed" });
  },
);

billingRouter.post(
  "/preview",
  validate({ body: z.object({ plan, period }) }),
  async (req, res) => {
    res.json(await previewChange(req.userId, req.valid.body));
  },
);

// Answers with the profile, which has the new plan
const sendProfile = async (req, res) => {
  res.json({ user: await getProfile(req.userId) });
};

billingRouter.post(
  "/change",
  validate({
    body: z.object({ plan, period, proration_date: z.number().int() }),
  }),
  async (req, res) => {
    const { proration_date: prorationDate, ...choice } = req.valid.body;
    await changePlan(req.userId, { ...choice, prorationDate });
    await sendProfile(req, res);
  },
);

billingRouter.post("/cancel", async (req, res) => {
  await cancelPlan(req.userId);
  await sendProfile(req, res);
});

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
