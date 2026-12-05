import { addDays, addMonths, compareIsoDate, diffDays, type IsoDate } from '@/lib/dates';
import { mulRatio, ratio, type Ratio } from './money/money';

export const BILLING_CYCLES = ['weekly', 'monthly', 'quarterly', 'yearly', 'custom'] as const;
export type BillingCycle = (typeof BILLING_CYCLES)[number];

/**
 * Exact factor that converts one charge per cycle into a monthly equivalent.
 *   weekly    × 52/12
 *   monthly   × 1
 *   quarterly × 1/3
 *   yearly    × 1/12
 *   custom    × (365.2425 / 12) / days   (mean Gregorian month)
 */
export function monthlyFactor(cycle: BillingCycle, customIntervalDays?: number | null): Ratio {
  switch (cycle) {
    case 'weekly':
      return ratio(52, 12);
    case 'monthly':
      return ratio(1);
    case 'quarterly':
      return ratio(1, 3);
    case 'yearly':
      return ratio(1, 12);
    case 'custom': {
      if (!customIntervalDays || customIntervalDays <= 0 || !Number.isInteger(customIntervalDays)) {
        throw new Error('Custom cycle requires a positive integer interval in days');
      }
      return ratio(3_652_425n, 120_000n * BigInt(customIntervalDays));
    }
  }
}

/** Monthly-equivalent cost (exact, in minor units). */
export function monthlyEquivalent(
  amountMinor: number,
  cycle: BillingCycle,
  customIntervalDays?: number | null,
): Ratio {
  return mulRatio(ratio(amountMinor), monthlyFactor(cycle, customIntervalDays));
}

/** Yearly-equivalent cost (exact, in minor units). */
export function yearlyEquivalent(
  amountMinor: number,
  cycle: BillingCycle,
  customIntervalDays?: number | null,
): Ratio {
  return mulRatio(monthlyEquivalent(amountMinor, cycle, customIntervalDays), ratio(12));
}

/** The n-th renewal date after `anchor` (n = 0 returns the anchor). Anchored to avoid month-end drift. */
export function nthRenewal(
  anchor: IsoDate,
  cycle: BillingCycle,
  n: number,
  customIntervalDays?: number | null,
): IsoDate {
  switch (cycle) {
    case 'weekly':
      return addDays(anchor, 7 * n);
    case 'monthly':
      return addMonths(anchor, n);
    case 'quarterly':
      return addMonths(anchor, 3 * n);
    case 'yearly':
      return addMonths(anchor, 12 * n);
    case 'custom':
      if (!customIntervalDays || customIntervalDays <= 0) {
        throw new Error('Custom cycle requires a positive interval in days');
      }
      return addDays(anchor, customIntervalDays * n);
  }
}

/**
 * First renewal on or after `onOrAfter`, given the subscription's start (anchor) date.
 * If the anchor is in the future it is returned as-is.
 */
export function nextRenewalDate(
  anchor: IsoDate,
  cycle: BillingCycle,
  onOrAfter: IsoDate,
  customIntervalDays?: number | null,
): IsoDate {
  if (compareIsoDate(anchor, onOrAfter) >= 0) return anchor;
  // Estimate n from elapsed days, then correct; keeps this O(1) for old anchors.
  const approxDays: Record<BillingCycle, number> = {
    weekly: 7,
    monthly: 30.436875,
    quarterly: 91.310625,
    yearly: 365.2425,
    custom: customIntervalDays ?? 30,
  };
  let n = Math.max(0, Math.floor(diffDays(anchor, onOrAfter) / approxDays[cycle]) - 1);
  let date = nthRenewal(anchor, cycle, n, customIntervalDays);
  while (compareIsoDate(date, onOrAfter) < 0) {
    n += 1;
    date = nthRenewal(anchor, cycle, n, customIntervalDays);
  }
  return date;
}

/** All renewal dates in [from, to] inclusive. */
export function renewalsBetween(
  anchor: IsoDate,
  cycle: BillingCycle,
  from: IsoDate,
  to: IsoDate,
  customIntervalDays?: number | null,
): IsoDate[] {
  const out: IsoDate[] = [];
  let date = nextRenewalDate(anchor, cycle, from, customIntervalDays);
  let guard = 0;
  while (compareIsoDate(date, to) <= 0 && guard < 1000) {
    out.push(date);
    date = nextRenewalDate(anchor, cycle, addDays(date, 1), customIntervalDays);
    guard += 1;
  }
  return out;
}
