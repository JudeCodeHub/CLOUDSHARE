import Stripe from "stripe";
import { env } from "../../config/env.js";

export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, {
      // Uses the global fetch, so the tests can answer instead of Stripe
      httpClient: Stripe.createFetchHttpClient((...args) => fetch(...args)),
    })
  : null;

// US cents. A year costs less than twelve months.
export const PAID_PLANS = {
  standard: { name: "Standard", monthly: 500, yearly: 4800 },
  pro: { name: "Pro", monthly: 1200, yearly: 12000 },
};

export const productId = (plan) => `cloudshare_${plan}`;
export const lookupKey = (plan, period) => `cloudshare_${plan}_${period}`;
