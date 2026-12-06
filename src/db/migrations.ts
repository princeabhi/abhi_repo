/**
 * Ordered schema migrations. Each entry upgrades the DB from version i to i+1
 * (tracked with PRAGMA user_version). Never edit a shipped migration — append.
 */
export const MIGRATIONS: readonly string[] = [
  // 1 — initial schema
  `
  CREATE TABLE subscriptions (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    amount_minor INTEGER NOT NULL CHECK (amount_minor >= 0),
    currency TEXT NOT NULL,
    billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('weekly','monthly','quarterly','yearly','custom')),
    custom_interval_days INTEGER,
    start_date TEXT NOT NULL,
    next_renewal_date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active','trial','paused','cancelled')),
    trial_end_date TEXT,
    payment_method_label TEXT,
    source TEXT NOT NULL CHECK (source IN ('gmail','sms','manual')),
    confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
    notes TEXT,
    color TEXT NOT NULL,
    is_unused INTEGER NOT NULL DEFAULT 0,
    merchant_key TEXT,
    plan_label TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX idx_subscriptions_status ON subscriptions(status);
  CREATE INDEX idx_subscriptions_merchant ON subscriptions(merchant_key);

  CREATE TABLE charges (
    id TEXT PRIMARY KEY NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    amount_minor INTEGER NOT NULL,
    currency TEXT NOT NULL,
    date TEXT NOT NULL,
    tax_amount_minor INTEGER,
    kind TEXT NOT NULL DEFAULT 'charge' CHECK (kind IN ('charge','refund')),
    source_ref TEXT,
    UNIQUE (subscription_id, source_ref)
  );
  CREATE INDEX idx_charges_sub_date ON charges(subscription_id, date);

  CREATE TABLE detections (
    id TEXT PRIMARY KEY NOT NULL,
    source TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    confidence REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL
  );

  CREATE TABLE fx_rates (
    base TEXT NOT NULL,
    quote TEXT NOT NULL,
    rate_scaled TEXT NOT NULL,
    as_of TEXT NOT NULL,
    provider TEXT NOT NULL,
    fetched_at TEXT NOT NULL,
    PRIMARY KEY (base, quote)
  );

  CREATE TABLE scan_log (
    source_ref_hash TEXT PRIMARY KEY NOT NULL,
    scanned_at TEXT NOT NULL
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE reminders (
    id TEXT PRIMARY KEY NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES subscriptions(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    fire_date TEXT NOT NULL,
    notification_id TEXT
  );
  `,
];
