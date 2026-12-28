import { HttpError } from "../../lib/errors.js";
import {
  findSubscription,
  getCustomerId,
  getPrice,
  planOf,
  syncPlan,
} from "./billing.js";
import { stripe } from "./stripe.js";

const toDate = (seconds) => new Date(seconds * 1000);

// Link is Stripe's saved checkout, which hides the card behind an email
const toCard = (method) => {
  if (method?.link) return { brand: "link", email: method.link.email };
  if (!method?.card) return null;
  const { brand, last4, exp_month, exp_year } = method.card;
  return { brand, last4, exp_month, exp_year };
};

// The subscription's own card wins over the customer's default
const getCard = async (customer, subscription) => {
  const id = subscription?.default_payment_method;
  if (id) return toCard(await stripe.paymentMethods.retrieve(id));
  const { invoice_settings } = await stripe.customers.retrieve(customer, {
    expand: ["invoice_settings.default_payment_method"],
  });
  return toCard(invoice_settings?.default_payment_method);
};

const listInvoices = async (customer) => {
  const { data } = await stripe.invoices.list({ customer, limit: 12 });
  return data
    .filter((invoice) => invoice.status !== "draft")
    .map((invoice) => ({
      id: invoice.id,
      date: toDate(invoice.created),
      // Cents
      amount: invoice.total,
      status: invoice.status,
      url: invoice.hosted_invoice_url,
      pdf: invoice.invoice_pdf,
    }));
};

// Everything the Billing section shows
export const getBilling = async (userId) => {
  const customer = await getCustomerId(userId);
  if (!customer) return { subscription: null, card: null, invoices: [] };
  const subscription = await findSubscription(customer);
  const current = subscription && planOf(subscription);
  const [card, invoices] = await Promise.all([
    getCard(customer, subscription),
    listInvoices(customer),
  ]);
  return {
    subscription: current && {
      plan: current.plan,
      period: current.period,
      renews_at: current.renewsAt,
      cancels: current.cancels,
      amount: subscription.items.data[0].price.unit_amount,
    },
    card,
    invoices,
  };
};

const requireSubscription = async (userId) => {
  const customer = await getCustomerId(userId);
  const subscription = customer && (await findSubscription(customer));
  if (!subscription) throw new HttpError(400, "You have no paid plan");
  return { customer, subscription };
};

// Stripe has two ways to say "ends later", and each is undone differently
const keepRunning = (subscription) => {
  if (subscription.cancel_at_period_end) {
    return { cancel_at_period_end: false };
  }
  return subscription.cancel_at ? { cancel_at: "" } : {};
};

export const cancelPlan = async (userId) => {
  const { subscription } = await requireSubscription(userId);
  await stripe.subscriptions.update(subscription.id, {
    cancel_at_period_end: true,
  });
  await syncPlan(userId);
};

const toItems = async (subscription, { plan, period }) => [
  { id: subscription.items.data[0].id, price: await getPrice(plan, period) },
];

// What switching costs today. Below zero is credit for later payments.
export const previewChange = async (userId, choice) => {
  const { customer, subscription } = await requireSubscription(userId);
  const prorationDate = Math.floor(Date.now() / 1000);
  const invoice = await stripe.invoices.createPreview({
    customer,
    subscription: subscription.id,
    subscription_details: {
      items: await toItems(subscription, choice),
      proration_behavior: "always_invoice",
      proration_date: prorationDate,
    },
  });
  return { amount: invoice.total, proration_date: prorationDate };
};

export const changePlan = async (userId, { prorationDate, ...choice }) => {
  const { subscription } = await requireSubscription(userId);
  // Only a recent preview, so the price is the one that was shown
  const isRecent = Math.abs(Date.now() / 1000 - prorationDate) < 60 * 60;
  try {
    await stripe.subscriptions.update(subscription.id, {
      ...keepRunning(subscription),
      items: await toItems(subscription, choice),
      proration_behavior: "always_invoice",
      ...(isRecent && { proration_date: prorationDate }),
      // Nothing changes when the card is declined
      payment_behavior: "error_if_incomplete",
    });
  } catch (error) {
    if (error.type !== "StripeCardError") throw error;
    throw new HttpError(
      402,
      `${error.message} Change your card and try again.`,
    );
  }
  await syncPlan(userId);
};

// Card numbers go from the browser to Stripe, never through this server
export const startCardChange = async (userId) => {
  const customer = await getCustomerId(userId);
  if (!customer) throw new HttpError(400, "You have no card yet");
  const intent = await stripe.setupIntents.create({
    customer,
    allowed_payment_method_types: ["card"],
    // So that renewals can charge it
    usage: "off_session",
  });
  return intent.client_secret;
};

// Makes the card that Stripe just saved the one that pays
export const applyNewCard = async (userId, setupIntentId) => {
  const { customer, subscription } = await requireSubscription(userId);
  const intent = await stripe.setupIntents.retrieve(setupIntentId);
  if (intent.customer !== customer || intent.status !== "succeeded") {
    throw new HttpError(400, "The card was not saved");
  }
  const method = intent.payment_method;
  await stripe.customers.update(customer, {
    invoice_settings: { default_payment_method: method },
  });
  await stripe.subscriptions.update(subscription.id, {
    default_payment_method: method,
  });
};
