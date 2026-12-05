import { convertMinor, convertRatio, hasRate, rebaseToUsd, scaleRate, type RateTable } from '@/domain/money/fx';
import { ratio, roundHalfEven } from '@/domain/money/money';

// Fixed, test-only rates (quote per 1 USD). GCC pegs are real; INR/EUR are illustrative.
const table: RateTable = {
  base: 'USD',
  asOf: '2026-12-01',
  provider: 'test',
  rates: {
    SAR: scaleRate('3.75'),
    AED: scaleRate('3.6725'),
    QAR: scaleRate('3.64'),
    BHD: scaleRate('0.376'),
    OMR: scaleRate('0.3845'),
    KWD: scaleRate('0.3075'),
    INR: scaleRate('84.5'),
    EUR: scaleRate('0.95'),
  },
};

describe('convertMinor', () => {
  it('returns identical amount for same currency', () => {
    expect(convertMinor(4999, 'SAR', 'SAR', null)).toBe(4999);
  });

  it('SAR ↔ USD at the 3.75 peg', () => {
    expect(convertMinor(375_00, 'SAR', 'USD', table)).toBe(100_00);
    expect(convertMinor(100_00, 'USD', 'SAR', table)).toBe(375_00);
  });

  it('AED ↔ USD at the 3.6725 peg', () => {
    expect(convertMinor(367_25, 'AED', 'USD', table)).toBe(100_00);
    expect(convertMinor(100_00, 'USD', 'AED', table)).toBe(367_25);
  });

  it('SAR ↔ AED cross rate via USD', () => {
    // 100 SAR = 26.6667 USD = 97.9333 AED → 97.93
    expect(convertMinor(100_00, 'SAR', 'AED', table)).toBe(97_93);
    // 100 AED = 27.2294 USD = 102.1103 SAR → 102.11
    expect(convertMinor(100_00, 'AED', 'SAR', table)).toBe(102_11);
  });

  it('SAR / AED ↔ INR', () => {
    // 49.99 SAR → 13.330666 USD → 1126.4413 INR
    expect(convertMinor(49_99, 'SAR', 'INR', table)).toBe(1126_44);
    // 1000 INR → 11.83432 USD → 43.4615 AED
    expect(convertMinor(1000_00, 'INR', 'AED', table)).toBe(43_46);
    expect(convertMinor(1000_00, 'INR', 'USD', table)).toBe(11_83);
  });

  it('handles 3-decimal currencies on both sides', () => {
    // 1 USD = 0.3075 KWD → 1.000 USD → 0.308 KWD (0.3075 rounds half-even to 0.308)
    expect(convertMinor(1_00, 'USD', 'KWD', table)).toBe(308);
    // 10.000 KWD → 32.5203 USD → 121.95 SAR
    expect(convertMinor(10_000, 'KWD', 'SAR', table)).toBe(121_95);
    // 1.000 BHD → 2.6596 USD → 1.023 OMR
    expect(convertMinor(1_000, 'BHD', 'OMR', table)).toBe(1_023);
    // 100 SAR → 26.6667 USD → 10.027 BHD
    expect(convertMinor(100_00, 'SAR', 'BHD', table)).toBe(10_027);
  });

  it('returns null when a rate is missing — never guesses', () => {
    expect(convertMinor(100, 'SAR', 'JPY', table)).toBeNull();
    expect(convertMinor(100, 'SAR', 'AED', null)).toBeNull();
    expect(hasRate(null, 'USD')).toBe(true);
    expect(hasRate(table, 'JPY')).toBe(false);
  });

  it('round-trips without drift beyond 1 minor unit', () => {
    for (const amt of [1, 99, 4999, 123_456, 9_999_999]) {
      const aed = convertMinor(amt, 'SAR', 'AED', table)!;
      const back = convertMinor(aed, 'AED', 'SAR', table)!;
      expect(Math.abs(back - amt)).toBeLessThanOrEqual(1);
    }
  });

  it('keeps exact ratios for chained math', () => {
    const r = convertRatio(ratio(4999, 3), 'SAR', 'USD', table)!;
    expect(roundHalfEven(r)).toBe(444); // 16.663333 SAR → 4.4435 USD
  });
});

describe('rebaseToUsd', () => {
  it('converts EUR-based rates (e.g. Frankfurter) to USD pivot', () => {
    const eurBased = { USD: scaleRate('1.05'), INR: scaleRate('88.725') };
    const usd = rebaseToUsd('EUR', eurBased);
    expect(usd.USD).toBe(10n ** 12n);
    expect(usd.INR).toBe(scaleRate('84.5'));
    // EUR per USD = 1 / 1.05
    expect(usd.EUR).toBe(952_380_952_381n);
  });
});
