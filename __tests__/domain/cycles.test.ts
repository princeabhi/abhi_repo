import {
  monthlyEquivalent,
  nextRenewalDate,
  nthRenewal,
  renewalsBetween,
  yearlyEquivalent,
} from '@/domain/cycles';
import { roundHalfEven } from '@/domain/money/money';
import { addMonths, diffDays, isIsoDate } from '@/lib/dates';

describe('cycle normalization', () => {
  it('monthly is identity', () => {
    expect(roundHalfEven(monthlyEquivalent(4999, 'monthly'))).toBe(4999);
    expect(roundHalfEven(yearlyEquivalent(4999, 'monthly'))).toBe(59988);
  });

  it('weekly × 52 / 12', () => {
    // 10.00/week → 43.333/month → 520.00/year
    expect(roundHalfEven(monthlyEquivalent(1000, 'weekly'))).toBe(4333);
    expect(roundHalfEven(yearlyEquivalent(1000, 'weekly'))).toBe(52000);
  });

  it('quarterly ÷ 3', () => {
    expect(roundHalfEven(monthlyEquivalent(9000, 'quarterly'))).toBe(3000);
    expect(roundHalfEven(yearlyEquivalent(9000, 'quarterly'))).toBe(36000);
  });

  it('yearly ÷ 12 (exact, no float drift)', () => {
    expect(roundHalfEven(monthlyEquivalent(119_88, 'yearly'))).toBe(9_99);
    expect(roundHalfEven(yearlyEquivalent(119_88, 'yearly'))).toBe(119_88);
    // 3-decimal currency: 12.000 KWD/year → 1.000 KWD/month
    expect(roundHalfEven(monthlyEquivalent(12_000, 'yearly'))).toBe(1_000);
  });

  it('custom interval uses mean Gregorian month', () => {
    // 30.436875-day interval == exactly one month on average
    // 60-day interval: 100.00 × 30.436875 / 60 = 50.73
    expect(roundHalfEven(monthlyEquivalent(10000, 'custom', 60))).toBe(5073);
    // 365-day interval yearly-equivalent ≈ the amount
    expect(roundHalfEven(yearlyEquivalent(10000, 'custom', 365))).toBe(10007);
  });

  it('custom without interval throws', () => {
    expect(() => monthlyEquivalent(100, 'custom', null)).toThrow();
    expect(() => monthlyEquivalent(100, 'custom', 0)).toThrow();
  });
});

describe('dates', () => {
  it('clamps month-end when adding months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
  });

  it('validates ISO dates', () => {
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('26-01-01')).toBe(false);
  });
});

describe('renewal dates', () => {
  it('anchors to start date so month-end does not drift', () => {
    expect(nthRenewal('2026-01-31', 'monthly', 1)).toBe('2026-02-28');
    expect(nthRenewal('2026-01-31', 'monthly', 2)).toBe('2026-03-31');
    expect(nthRenewal('2026-01-31', 'quarterly', 1)).toBe('2026-04-30');
    expect(nthRenewal('2024-02-29', 'yearly', 1)).toBe('2025-02-28');
    expect(nthRenewal('2024-02-29', 'yearly', 4)).toBe('2028-02-29');
  });

  it('finds next renewal on or after today', () => {
    expect(nextRenewalDate('2026-01-15', 'monthly', '2026-12-05')).toBe('2026-12-15');
    expect(nextRenewalDate('2026-01-15', 'monthly', '2026-12-15')).toBe('2026-12-15');
    expect(nextRenewalDate('2026-01-15', 'monthly', '2026-12-16')).toBe('2027-01-15');
    expect(nextRenewalDate('2026-12-20', 'monthly', '2026-12-05')).toBe('2026-12-20');
    expect(nextRenewalDate('2026-11-30', 'weekly', '2026-12-05')).toBe('2026-12-07');
    expect(nextRenewalDate('2020-03-10', 'yearly', '2026-12-05')).toBe('2027-03-10');
    expect(nextRenewalDate('2026-10-01', 'custom', '2026-12-05', 45)).toBe('2026-12-30');
  });

  it('is correct for very old anchors', () => {
    const d = nextRenewalDate('2001-05-31', 'monthly', '2026-12-05');
    expect(d).toBe('2026-12-31');
    expect(diffDays('2026-12-05', d)).toBeGreaterThanOrEqual(0);
  });

  it('lists renewals in a window', () => {
    expect(renewalsBetween('2026-01-10', 'weekly', '2026-12-01', '2026-12-31')).toEqual([
      '2026-12-05',
      '2026-12-12',
      '2026-12-19',
      '2026-12-26',
    ]);
  });
});
