ALTER TABLE users
  ADD COLUMN stripe_customer_id TEXT UNIQUE,
  -- Filled from Stripe while there is a subscription
  ADD COLUMN plan_period TEXT CHECK (plan_period IN ('monthly', 'yearly')),
  ADD COLUMN plan_renews_at TIMESTAMPTZ,
  ADD COLUMN plan_cancels BOOLEAN NOT NULL DEFAULT false;
