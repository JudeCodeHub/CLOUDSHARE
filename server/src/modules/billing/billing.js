import { env } from "../../config/env.js";
import { query, withUserLock } from "../../db/pool.js";
import { HttpError } from "../../lib/errors.js";
import { PLANS } from "../plans/plans.js";
import { lookupKey, productId, stripe, PAID_PLANS } from "./stripe.js";

// past_due keeps the plan while Stripe tries the card again
const PAYING = ["active", "trialing", "past_due"];
const PLAN_PAGE = "/settings/plan";

const getCustomerId = async (userId) => {
  const { rows } = await query(
    "SELECT stripe_customer_id FROM users WHERE id = $1",
    [userId],
  );
  return rows[0]?.stripe_customer_id;
};

const findSubscription = async (customer) => {
  const { data } = await stripe.subscriptions.list({ customer, limit: 100 });
  return data.find((subscription) => PAYING.includes(subscription.status));
};

const planOf = (subscription) => {
  const [item] = subscription.items.data;
  const plan = Object.keys(PAID_PLANS).find(
    (id) => productId(id) === item.price.product,
  );
  // Ignores subscriptions to anything this app does not sell
  if (!plan) return null;
  return {
    plan,
    period: item.price.recurring.interval === "year" ? "yearly" : "monthly",
    renewsAt: new Date(
      (subscription.cancel_at ?? item.current_period_end) * 1000,
    ),
    cancels: !!(subscription.cancel_at_period_end || subscription.cancel_at),
  };
};

// Copies the subscription from Stripe, which always has the latest state
export const syncPlan = (userId) =>
  withUserLock(userId, async (db) => {
    const { rows } = await db.query(
      "SELECT stripe_customer_id FROM users WHERE id = $1",
      [userId],
    );
    const customer = rows[0].stripe_customer_id;
    if (!customer) return;
    const subscription = await findSubscription(customer);
    const current = subscription && planOf(subscription);
    const plan = current?.plan ?? "free";
    await db.query(
      `UPDATE users SET plan = $2, storage_limit = $3, plan_period = $4,
         plan_renews_at = $5, plan_cancels = $6, updated_at = now()
       WHERE id = $1`,
      [
        userId,
        plan,
        PLANS[plan].storage,
        current?.period ?? null,
        current?.renewsAt ?? null,
        current?.cancels ?? false,
      ],
    );
  });

export const syncCustomer = async (customer) => {
  const { rows } = await query(
    "SELECT id FROM users WHERE stripe_customer_id = $1",
    [customer],
  );
  if (rows.length > 0) await syncPlan(rows[0].id);
};

const ensureCustomer = async (userId) => {
  const existing = await getCustomerId(userId);
  if (existing) return existing;
  const { rows } = await query("SELECT name, email FROM users WHERE id = $1", [
    userId,
  ]);
  // The key makes two clicks at once create only one customer
  const customer = await stripe.customers.create(
    { ...rows[0], metadata: { user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  await query("UPDATE users SET stripe_customer_id = $2 WHERE id = $1", [
    userId,
    customer.id,
  ]);
  return customer.id;
};

const getPrice = async (plan, period) => {
  const { data } = await stripe.prices.list({
    lookup_keys: [lookupKey(plan, period)],
    active: true,
  });
  if (data.length === 0) {
    throw new HttpError(503, "Payments are not set up yet");
  }
  return data[0].id;
};

// Returns the address of Stripe's payment page
export const startCheckout = async (userId, { plan, period }) => {
  const customer = await ensureCustomer(userId);
  if (await findSubscription(customer)) {
    await syncPlan(userId);
    throw new HttpError(409, "You already have a paid plan");
  }
  // An older payment page left open could otherwise charge a second time
  const open = await stripe.checkout.sessions.list({
    customer,
    status: "open",
  });
  await Promise.all(
    open.data.map((session) => stripe.checkout.sessions.expire(session.id)),
  );
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer,
    line_items: [{ price: await getPrice(plan, period), quantity: 1 }],
    success_url: `${env.CLIENT_URL}${PLAN_PAGE}?checkout=done`,
    cancel_url: `${env.CLIENT_URL}${PLAN_PAGE}`,
  });
  return session.url;
};

const findPortalConfiguration = async () => {
  const { data } = await stripe.billingPortal.configurations.list({
    limit: 100,
    active: true,
  });
  const found = data.find((item) => item.metadata?.app === "cloudshare");
  if (!found) throw new HttpError(503, "Payments are not set up yet");
  return found.id;
};

// Stripe's page for cards, invoices and cancelling; with a plan, for switching
export const openPortal = async (userId, { plan, period }) => {
  const customer = await getCustomerId(userId);
  if (!customer) throw new HttpError(400, "You have nothing to manage yet");
  const returnUrl = `${env.CLIENT_URL}${PLAN_PAGE}`;
  const options = {
    customer,
    configuration: await findPortalConfiguration(),
    return_url: returnUrl,
  };
  const subscription = plan && (await findSubscription(customer));
  // A cancelled plan has to be resumed first, on the portal's main page
  if (subscription && !planOf(subscription)?.cancels) {
    const [item] = subscription.items.data;
    options.flow_data = {
      type: "subscription_update_confirm",
      subscription_update_confirm: {
        subscription: subscription.id,
        items: [
          { id: item.id, price: await getPrice(plan, period), quantity: 1 },
        ],
      },
      after_completion: {
        type: "redirect",
        redirect: { return_url: returnUrl },
      },
    };
  }
  const session = await stripe.billingPortal.sessions.create(options);
  return session.url;
};

// Deleting the customer also ends the subscription, so nobody keeps paying
export const deleteCustomer = async (customer) => {
  if (!stripe || !customer) return;
  try {
    await stripe.customers.del(customer);
  } catch (error) {
    if (error.code !== "resource_missing") throw error;
  }
};
