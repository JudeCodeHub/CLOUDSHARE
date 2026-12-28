import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import Stripe from "stripe";
import { startTestServer } from "./helpers.js";

const GB = 1024 ** 3;
const PERIOD_END = 1_900_000_000;

let server;
let subscriptions = [];
const calls = [];
const realFetch = globalThis.fetch;

const list = (data) => Response.json({ object: "list", data });

before(async () => {
  // Answers instead of Stripe
  globalThis.fetch = async (url, options) => {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "api.stripe.com") return realFetch(url, options);
    const call = `${options.method} ${pathname}`;
    calls.push(call);
    if (call === "POST /v1/customers") {
      return Response.json({ id: `cus_${calls.length}` });
    }
    if (call === "GET /v1/subscriptions") return list(subscriptions);
    if (call === "GET /v1/prices") return list([{ id: "price_1" }]);
    if (call === "GET /v1/checkout/sessions") return list([{ id: "cs_old" }]);
    if (call === "POST /v1/checkout/sessions/cs_old/expire") {
      return Response.json({ id: "cs_old" });
    }
    if (call === "POST /v1/checkout/sessions") {
      return Response.json({ url: "https://checkout.stripe.test/pay" });
    }
    if (pathname.startsWith("/v1/customers/")) {
      return Response.json({ deleted: true });
    }
    throw new Error(`Unexpected call to Stripe: ${call}`);
  };
  server = await startTestServer("billing");
});
after(() => {
  globalThis.fetch = realFetch;
  return server?.stop();
});

const subscription = (changes = {}) => ({
  id: "sub_1",
  status: "active",
  cancel_at: null,
  cancel_at_period_end: false,
  items: {
    data: [
      {
        id: "si_1",
        current_period_end: PERIOD_END,
        price: {
          product: "cloudshare_pro",
          recurring: { interval: "year" },
        },
      },
    ],
  },
  ...changes,
});
const sync = async (user) => (await user.post("/api/billing/sync")).data.user;
const checkout = (user) =>
  user.post("/api/billing/checkout", { plan: "pro", period: "yearly" });

test("paying changes the plan, and cancelling changes it back", async () => {
  subscriptions = [];
  const user = await server.createUser();
  const started = await checkout(user);
  assert.equal(started.data.url, "https://checkout.stripe.test/pay");
  assert.ok(calls.includes("POST /v1/checkout/sessions/cs_old/expire"));
  // Opening the payment page is not paying
  assert.equal((await sync(user)).plan, "free");

  subscriptions = [subscription()];
  const paid = await sync(user);
  assert.equal(paid.plan, "pro");
  assert.equal(paid.plan_period, "yearly");
  assert.equal(paid.storage_limit, 200 * GB);
  assert.equal(paid.plan_cancels, false);
  assert.equal((await checkout(user)).status, 409);

  subscriptions = [subscription({ cancel_at_period_end: true })];
  assert.equal((await sync(user)).plan_cancels, true);

  subscriptions = [subscription({ status: "canceled" })];
  const ended = await sync(user);
  assert.equal(ended.plan, "free");
  assert.equal(ended.storage_limit, GB);
  assert.equal(ended.plan_renews_at, null);
});

test("the webhook only accepts messages signed by Stripe", async () => {
  subscriptions = [];
  const user = await server.createUser();
  await checkout(user);
  const { rows } = await server.pool.query(
    "SELECT stripe_customer_id FROM users WHERE id = $1",
    [user.id],
  );
  subscriptions = [subscription()];
  const payload = JSON.stringify({
    type: "customer.subscription.updated",
    data: { object: { customer: rows[0].stripe_customer_id } },
  });
  const send = (secret) =>
    realFetch(`${server.baseUrl}/api/billing/webhook`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "stripe-signature": Stripe.webhooks.generateTestHeaderString({
          payload,
          secret,
        }),
      },
      body: payload,
    });
  const plan = async () => (await user.get("/api/auth/me")).data.user.plan;

  assert.equal((await send("whsec_wrong")).status, 400);
  assert.equal(await plan(), "free");
  assert.equal((await send("whsec_test")).status, 200);
  assert.equal(await plan(), "pro");
});

test("deleting an account also ends its Stripe customer", async () => {
  subscriptions = [];
  const user = await server.createUser();
  await checkout(user);
  calls.length = 0;
  const { status } = await user.post("/api/auth/delete-account", {
    password: "correct-password",
  });
  assert.equal(status, 200);
  assert.ok(calls.some((call) => call.startsWith("DELETE /v1/customers/")));
});
