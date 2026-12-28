// Creates the plans in your Stripe account. Safe to run again.
import {
  lookupKey,
  PAID_PLANS,
  productId,
  stripe,
} from "./modules/billing/stripe.js";

if (!stripe) throw new Error("Set STRIPE_SECRET_KEY in .env first");

const ensureProduct = async (plan) => {
  try {
    return await stripe.products.retrieve(productId(plan));
  } catch (error) {
    if (error.code !== "resource_missing") throw error;
    return stripe.products.create({
      id: productId(plan),
      name: `CloudShare ${PAID_PLANS[plan].name}`,
    });
  }
};

const ensurePrice = async (plan, period) => {
  const key = lookupKey(plan, period);
  const amount = PAID_PLANS[plan][period];
  const { data } = await stripe.prices.list({
    lookup_keys: [key],
    active: true,
  });
  if (data[0]?.unit_amount === amount) return data[0].id;
  const price = await stripe.prices.create({
    product: productId(plan),
    currency: "usd",
    unit_amount: amount,
    recurring: { interval: period === "yearly" ? "year" : "month" },
    lookup_key: key,
    // Moves the key over when the amount changed
    transfer_lookup_key: true,
  });
  return price.id;
};

for (const plan of Object.keys(PAID_PLANS)) {
  await ensureProduct(plan);
  await ensurePrice(plan, "monthly");
  await ensurePrice(plan, "yearly");
}

console.log("Stripe is ready: 2 plans and 4 prices");
