import { addDays, compareIsoDate, diffDays, type IsoDate } from '@/lib/dates';
import { monthlyEquivalent } from './cycles';
import { convertRatio, type RateTable } from './money/fx';
import { addRatio, mulRatio, ratio, roundHalfEven, ZERO, type Money, type Ratio } from './money/money';
import type { Category, Subscription } from './schemas';

/** Statuses that count towards recurring spend. */
export function isSpending(s: Subscription): boolean {
  return s.status === 'active';
}

export interface SpendTotals {
  monthly: Money;
  yearly: Money;
  /** Currencies that could not be converted (no FX rate yet); excluded from totals. */
  unconvertedCurrencies: string[];
  includedCount: number;
}

/** Monthly-equivalent amount of one subscription in the base currency (exact). */
export function monthlyInBase(
  s: Subscription,
  base: string,
  rates: RateTable | null,
): Ratio | null {
  const monthly = monthlyEquivalent(s.amountMinor, s.billingCycle, s.customIntervalDays);
  return convertRatio(monthly, s.currency, base, rates);
}

export function spendTotals(
  subs: readonly Subscription[],
  base: string,
  rates: RateTable | null,
): SpendTotals {
  let total = ZERO;
  const missing = new Set<string>();
  let included = 0;
  for (const s of subs) {
    if (!isSpending(s)) continue;
    const m = monthlyInBase(s, base, rates);
    if (!m) {
      missing.add(s.currency);
      continue;
    }
    total = addRatio(total, m);
    included += 1;
  }
  return {
    monthly: { amountMinor: roundHalfEven(total), currency: base },
    yearly: { amountMinor: roundHalfEven(mulRatio(total, ratio(12))), currency: base },
    unconvertedCurrencies: [...missing].sort(),
    includedCount: included,
  };
}

export interface BreakdownRow<K extends string> {
  key: K;
  monthly: Money;
  share: number; // 0..1 of converted total
  count: number;
}

function breakdown<K extends string>(
  subs: readonly Subscription[],
  base: string,
  rates: RateTable | null,
  keyOf: (s: Subscription) => K,
): BreakdownRow<K>[] {
  const acc = new Map<K, { total: Ratio; count: number }>();
  let grand = ZERO;
  for (const s of subs) {
    if (!isSpending(s)) continue;
    const m = monthlyInBase(s, base, rates);
    if (!m) continue;
    const k = keyOf(s);
    const cur = acc.get(k) ?? { total: ZERO, count: 0 };
    acc.set(k, { total: addRatio(cur.total, m), count: cur.count + 1 });
    grand = addRatio(grand, m);
  }
  const grandNum = Number(grand.n) / Number(grand.d);
  return [...acc.entries()]
    .map(([key, v]) => {
      const amountMinor = roundHalfEven(v.total);
      // share is a display-only proportion; float is acceptable here
      const share = grandNum > 0 ? Number(v.total.n) / Number(v.total.d) / grandNum : 0;
      return { key, monthly: { amountMinor, currency: base }, share, count: v.count };
    })
    .sort((a, b) => b.monthly.amountMinor - a.monthly.amountMinor);
}

export function byCategory(subs: readonly Subscription[], base: string, rates: RateTable | null) {
  return breakdown<Category>(subs, base, rates, (s) => s.category);
}

/** Breakdown by original currency (amounts shown converted to base for comparison). */
export function byCurrency(subs: readonly Subscription[], base: string, rates: RateTable | null) {
  return breakdown<string>(subs, base, rates, (s) => s.currency);
}

export interface UpcomingItem {
  subscription: Subscription;
  date: IsoDate;
  daysUntil: number;
  kind: 'renewal' | 'trial_end';
}

/** Renewals and trial ends within `windowDays` (default 30) from today, sorted by date. */
export function upcoming(
  subs: readonly Subscription[],
  today: IsoDate,
  windowDays = 30,
): UpcomingItem[] {
  const end = addDays(today, windowDays);
  const out: UpcomingItem[] = [];
  for (const s of subs) {
    if (s.status === 'active') {
      if (compareIsoDate(s.nextRenewalDate, today) >= 0 && compareIsoDate(s.nextRenewalDate, end) <= 0) {
        out.push({ subscription: s, date: s.nextRenewalDate, daysUntil: diffDays(today, s.nextRenewalDate), kind: 'renewal' });
      }
    } else if (s.status === 'trial' && s.trialEndDate) {
      if (compareIsoDate(s.trialEndDate, today) >= 0 && compareIsoDate(s.trialEndDate, end) <= 0) {
        out.push({ subscription: s, date: s.trialEndDate, daysUntil: diffDays(today, s.trialEndDate), kind: 'trial_end' });
      }
    }
  }
  return out.sort((a, b) => compareIsoDate(a.date, b.date) || a.subscription.name.localeCompare(b.subscription.name));
}

export interface DashboardStats {
  activeCount: number;
  trialCount: number;
  pausedCount: number;
  topCategory: Category | null;
}

export function dashboardStats(subs: readonly Subscription[], base: string, rates: RateTable | null): DashboardStats {
  const cats = byCategory(subs, base, rates);
  return {
    activeCount: subs.filter((s) => s.status === 'active').length,
    trialCount: subs.filter((s) => s.status === 'trial').length,
    pausedCount: subs.filter((s) => s.status === 'paused').length,
    topCategory: cats[0]?.key ?? null,
  };
}
