import { chargeSchema, subscriptionSchema, type Charge, type Subscription } from '@/domain/schemas';

export interface SubscriptionRow {
  id: string;
  name: string;
  category: string;
  amount_minor: number;
  currency: string;
  billing_cycle: string;
  custom_interval_days: number | null;
  start_date: string;
  next_renewal_date: string;
  status: string;
  trial_end_date: string | null;
  payment_method_label: string | null;
  source: string;
  confidence: number;
  notes: string | null;
  color: string;
  is_unused: number;
  merchant_key: string | null;
  plan_label: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChargeRow {
  id: string;
  subscription_id: string;
  amount_minor: number;
  currency: string;
  date: string;
  tax_amount_minor: number | null;
  kind: string;
  source_ref: string | null;
}

/** Row → validated domain object. Throws if the row is corrupt. */
export function rowToSubscription(r: SubscriptionRow): Subscription {
  return subscriptionSchema.parse({
    id: r.id,
    name: r.name,
    category: r.category,
    amountMinor: r.amount_minor,
    currency: r.currency,
    billingCycle: r.billing_cycle,
    customIntervalDays: r.custom_interval_days,
    startDate: r.start_date,
    nextRenewalDate: r.next_renewal_date,
    status: r.status,
    trialEndDate: r.trial_end_date,
    paymentMethodLabel: r.payment_method_label,
    source: r.source,
    confidence: r.confidence,
    notes: r.notes,
    color: r.color,
    isUnused: r.is_unused === 1,
    merchantKey: r.merchant_key,
    planLabel: r.plan_label,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });
}

export function subscriptionToRow(s: Subscription): SubscriptionRow {
  const v = subscriptionSchema.parse(s);
  return {
    id: v.id,
    name: v.name,
    category: v.category,
    amount_minor: v.amountMinor,
    currency: v.currency,
    billing_cycle: v.billingCycle,
    custom_interval_days: v.customIntervalDays,
    start_date: v.startDate,
    next_renewal_date: v.nextRenewalDate,
    status: v.status,
    trial_end_date: v.trialEndDate,
    payment_method_label: v.paymentMethodLabel,
    source: v.source,
    confidence: v.confidence,
    notes: v.notes,
    color: v.color,
    is_unused: v.isUnused ? 1 : 0,
    merchant_key: v.merchantKey,
    plan_label: v.planLabel,
    created_at: v.createdAt,
    updated_at: v.updatedAt,
  };
}

export function rowToCharge(r: ChargeRow): Charge {
  return chargeSchema.parse({
    id: r.id,
    subscriptionId: r.subscription_id,
    amountMinor: r.amount_minor,
    currency: r.currency,
    date: r.date,
    taxAmountMinor: r.tax_amount_minor,
    kind: r.kind,
    sourceRef: r.source_ref,
  });
}

export function chargeToRow(c: Charge): ChargeRow {
  const v = chargeSchema.parse(c);
  return {
    id: v.id,
    subscription_id: v.subscriptionId,
    amount_minor: v.amountMinor,
    currency: v.currency,
    date: v.date,
    tax_amount_minor: v.taxAmountMinor,
    kind: v.kind,
    source_ref: v.sourceRef,
  };
}
