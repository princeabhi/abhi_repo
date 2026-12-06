import { compareIsoDate, type IsoDate } from '@/lib/dates';
import { nextRenewalDate } from './cycles';
import {
  subscriptionInputSchema,
  subscriptionSchema,
  type Subscription,
  type SubscriptionInput,
  type SubscriptionSource,
} from './schemas';
import { merchantKeyFor } from './templates';

export interface BuildOptions {
  id: string;
  nowIso: string;
  today: IsoDate;
  source?: SubscriptionSource;
  confidence?: number;
  existing?: Subscription;
}

/** Create or update a validated Subscription from form input. */
export function buildSubscription(input: SubscriptionInput, opts: BuildOptions): Subscription {
  const parsed = subscriptionInputSchema.parse(input);
  const sub: Subscription = {
    ...parsed,
    id: opts.existing?.id ?? opts.id,
    merchantKey: parsed.merchantKey ?? merchantKeyFor(parsed.name),
    nextRenewalDate: nextRenewalDate(
      parsed.startDate,
      parsed.billingCycle,
      opts.today,
      parsed.customIntervalDays,
    ),
    trialEndDate: parsed.status === 'trial' ? parsed.trialEndDate : parsed.trialEndDate ?? null,
    source: opts.existing?.source ?? opts.source ?? 'manual',
    confidence: opts.existing?.confidence ?? opts.confidence ?? 1,
    createdAt: opts.existing?.createdAt ?? opts.nowIso,
    updatedAt: opts.nowIso,
  };
  return subscriptionSchema.parse(sub);
}

/**
 * Advance a stored next-renewal date that has passed. Returns the same object
 * when nothing changes so callers can cheaply detect updates.
 */
export function rollForward(sub: Subscription, today: IsoDate, nowIso: string): Subscription {
  if (sub.status === 'cancelled') return sub;
  if (compareIsoDate(sub.nextRenewalDate, today) >= 0) return sub;
  const next = nextRenewalDate(sub.startDate, sub.billingCycle, today, sub.customIntervalDays);
  if (next === sub.nextRenewalDate) return sub;
  return { ...sub, nextRenewalDate: next, updatedAt: nowIso };
}

/** Form defaults derived from an existing subscription. */
export function toInput(sub: Subscription): SubscriptionInput {
  return {
    name: sub.name,
    category: sub.category,
    amountMinor: sub.amountMinor,
    currency: sub.currency,
    billingCycle: sub.billingCycle,
    customIntervalDays: sub.customIntervalDays,
    startDate: sub.startDate,
    status: sub.status,
    trialEndDate: sub.trialEndDate,
    paymentMethodLabel: sub.paymentMethodLabel,
    notes: sub.notes,
    color: sub.color,
    isUnused: sub.isUnused,
    merchantKey: sub.merchantKey,
    planLabel: sub.planLabel,
  };
}
