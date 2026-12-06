import { convertMinor } from '@/domain/money/fx';
import { fetchLatestRates } from '@/services/fx/fxService';
import { FRANKFURTER_URL, OPEN_ER_API_URL, parseFrankfurter, parseOpenErApi } from '@/services/fx/providers';

// Response shapes mirror the providers' documented formats; values are test-only.
const openEr = {
  result: 'success',
  base_code: 'USD',
  time_last_update_unix: 1764806401, // 2025-12-04T00:00:01Z
  rates: { USD: 1, SAR: 3.75, AED: 3.6725, INR: 84.5, KWD: 0.3075, XDR: 0.75, ZZZ: 2 },
};
const frank = { amount: 1, base: 'USD', date: '2026-12-04', rates: { INR: 84.5, EUR: 0.95 } };

describe('FX providers', () => {
  it('parses open.er-api and drops non-ISO codes', () => {
    const t = parseOpenErApi(openEr);
    expect(t.asOf).toBe('2025-12-04');
    expect(t.rates.XDR).toBeUndefined();
    expect(t.rates.ZZZ).toBeUndefined();
    expect(convertMinor(100_00, 'SAR', 'AED', t)).toBe(97_93);
  });

  it('parses Frankfurter', () => {
    const t = parseFrankfurter(frank);
    expect(t.asOf).toBe('2026-12-04');
    expect(t.rates.SAR).toBeUndefined();
    expect(convertMinor(84_50, 'INR', 'USD', t)).toBe(1_00);
  });

  it('rejects malformed responses', () => {
    expect(() => parseOpenErApi({ result: 'error' })).toThrow();
    expect(() => parseFrankfurter({ base: 'EUR', date: '2026-01-01', rates: {} })).toThrow();
  });

  it('falls back to Frankfurter when the primary fails', async () => {
    const fetcher = jest.fn(async (url: string) => {
      if (url === OPEN_ER_API_URL) throw new Error('offline');
      if (url === FRANKFURTER_URL) return frank;
      throw new Error('unexpected');
    });
    const t = await fetchLatestRates(fetcher);
    expect(t.provider).toBe('frankfurter.app');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('throws when both providers fail', async () => {
    await expect(fetchLatestRates(async () => { throw new Error('offline'); })).rejects.toThrow(/open.er-api.*frankfurter/);
  });
});
