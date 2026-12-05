import { byCategory, byCurrency, dashboardStats, spendTotals, upcoming } from '@/domain/insights';
import { scaleRate, type RateTable } from '@/domain/money/fx';
import type { Subscription } from '@/domain/schemas';
import { buildSubscription, rollForward } from '@/domain/subscriptions';

const rates: RateTable = {
  base: 'USD',
  asOf: '2026-12-01',
  provider: 'test',
  rates: { SAR: scaleRate('3.75'), AED: scaleRate('3.6725'), INR: scaleRate('84.5'), KWD: scaleRate('0.3075') },
};

const TODAY = '2026-12-05';
let seq = 0;
function sub(partial: Partial<Parameters<typeof buildSubscription>[0]>): Subscription {
  seq += 1;
  return buildSubscription(
    {
      name: `Sub ${seq}`,
      category: 'video',
      amountMinor: 1000,
      currency: 'SAR',
      billingCycle: 'monthly',
      customIntervalDays: null,
      startDate: '2026-01-10',
      status: 'active',
      trialEndDate: null,
      paymentMethodLabel: null,
      notes: null,
      color: '#7C5CFF',
      isUnused: false,
      merchantKey: null,
      planLabel: null,
      ...partial,
    },
    { id: `id-${seq}`, nowIso: '2026-12-05T10:00:00.000Z', today: TODAY },
  );
}

describe('spendTotals', () => {
  it('normalizes cycles and converts to base currency', () => {
    const subs = [
      sub({ amountMinor: 4999, currency: 'SAR', billingCycle: 'monthly' }), // 49.99 SAR/mo
      sub({ amountMinor: 36_725, currency: 'AED', billingCycle: 'yearly' }), // 367.25 AED/yr = 100 USD/yr = 31.25 SAR/mo
      sub({ amountMinor: 1000, currency: 'SAR', billingCycle: 'weekly' }), // 43.333 SAR/mo
    ];
    const t = spendTotals(subs, 'SAR', rates);
    // 49.99 + 31.25 + 43.3333 = 124.5733 → 124.57; yearly = 1494.88
    expect(t.monthly).toEqual({ amountMinor: 12457, currency: 'SAR' });
    expect(t.yearly).toEqual({ amountMinor: 149488, currency: 'SAR' });
    expect(t.unconvertedCurrencies).toEqual([]);
    expect(t.includedCount).toBe(3);
  });

  it('works in a 3-decimal base currency', () => {
    const t = spendTotals([sub({ amountMinor: 3750, currency: 'SAR' })], 'KWD', rates);
    // 37.50 SAR = 10 USD = 3.075 KWD
    expect(t.monthly).toEqual({ amountMinor: 3075, currency: 'KWD' });
  });

  it('excludes trial/paused/cancelled and reports unconvertible currencies', () => {
    const subs = [
      sub({ amountMinor: 1000 }),
      sub({ status: 'paused' }),
      sub({ status: 'cancelled' }),
      sub({ status: 'trial', trialEndDate: '2026-12-10' }),
      sub({ amountMinor: 500, currency: 'JPY' }),
    ];
    const t = spendTotals(subs, 'SAR', rates);
    expect(t.monthly.amountMinor).toBe(1000);
    expect(t.unconvertedCurrencies).toEqual(['JPY']);
  });

  it('is zero with no subscriptions', () => {
    expect(spendTotals([], 'INR', null).monthly).toEqual({ amountMinor: 0, currency: 'INR' });
  });
});

describe('breakdowns', () => {
  it('groups by category and currency with shares', () => {
    const subs = [
      sub({ category: 'music', amountMinor: 3000 }),
      sub({ category: 'video', amountMinor: 1000 }),
      sub({ category: 'music', amountMinor: 367_25, currency: 'AED', billingCycle: 'yearly' }),
    ];
    const cats = byCategory(subs, 'SAR', rates);
    expect(cats[0]?.key).toBe('music');
    expect(cats[0]?.monthly.amountMinor).toBe(6125);
    expect(cats[0]?.count).toBe(2);
    expect(cats.reduce((a, c) => a + c.share, 0)).toBeCloseTo(1, 6);

    const curr = byCurrency(subs, 'SAR', rates);
    expect(curr.map((c) => c.key)).toEqual(['SAR', 'AED']);
    expect(dashboardStats(subs, 'SAR', rates).topCategory).toBe('music');
  });
});

describe('upcoming', () => {
  it('lists renewals and trial ends in the next 30 days, sorted', () => {
    const a = sub({ name: 'A', startDate: '2026-01-20' }); // next 2026-12-20
    const b = sub({ name: 'B', startDate: '2026-01-07' }); // next 2026-12-07
    const c = sub({ name: 'C', startDate: '2026-02-10', billingCycle: 'yearly' }); // 2027-02-10, outside
    const d = sub({ name: 'D', status: 'trial', trialEndDate: '2026-12-08' });
    const e = sub({ name: 'E', status: 'paused' });
    const list = upcoming([a, b, c, d, e], TODAY);
    expect(list.map((i) => [i.subscription.name, i.date, i.daysUntil, i.kind])).toEqual([
      ['B', '2026-12-07', 2, 'renewal'],
      ['D', '2026-12-08', 3, 'trial_end'],
      ['A', '2026-12-20', 15, 'renewal'],
    ]);
  });
});

describe('rollForward', () => {
  it('advances a passed renewal date', () => {
    const s = sub({ startDate: '2026-01-10' });
    expect(s.nextRenewalDate).toBe('2026-12-10');
    const rolled = rollForward(s, '2026-12-11', 'now');
    expect(rolled.nextRenewalDate).toBe('2027-01-10');
    expect(rollForward(rolled, '2026-12-11', 'now')).toBe(rolled);
  });
});

describe('buildSubscription validation', () => {
  it('requires a trial end date for trials and interval for custom', () => {
    expect(() => sub({ status: 'trial', trialEndDate: null })).toThrow();
    expect(() => sub({ billingCycle: 'custom', customIntervalDays: null })).toThrow();
    expect(() => sub({ currency: 'XXX' })).toThrow();
    expect(() => sub({ amountMinor: 1.5 })).toThrow();
    expect(() => sub({ name: '   ' })).toThrow();
  });

  it('derives a merchant key', () => {
    expect(sub({ name: 'OSN+' }).merchantKey).toBe('osnplus');
  });
});
