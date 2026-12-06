import { z } from 'zod';
import { isCurrencyCode } from '@/domain/money/currencies';
import { RATE_PIVOT, scaleRate, type RateTable } from '@/domain/money/fx';

/** Primary provider: ExchangeRate-API open access endpoint (no key, daily updates). */
export const OPEN_ER_API_URL = 'https://open.er-api.com/v6/latest/USD';
/** Fallback provider: Frankfurter (ECB reference rates; no GCC currencies). */
export const FRANKFURTER_URL = 'https://api.frankfurter.app/latest?from=USD';

const rateValue = z.union([z.number().positive(), z.string()]);

const openErSchema = z.object({
  result: z.literal('success'),
  base_code: z.literal('USD'),
  time_last_update_unix: z.number(),
  rates: z.record(z.string(), rateValue),
});

const frankfurterSchema = z.object({
  base: z.literal('USD'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rates: z.record(z.string(), rateValue),
});

function toScaledRates(raw: Record<string, number | string>): Record<string, bigint> {
  const out: Record<string, bigint> = {};
  for (const [code, value] of Object.entries(raw)) {
    if (!isCurrencyCode(code)) continue; // ignore non-ISO / withdrawn codes
    try {
      out[code] = scaleRate(value);
    } catch {
      // skip malformed values rather than failing the whole table
    }
  }
  out[RATE_PIVOT] = scaleRate('1');
  return out;
}

export function parseOpenErApi(json: unknown): RateTable {
  const data = openErSchema.parse(json);
  const asOf = new Date(data.time_last_update_unix * 1000).toISOString().slice(0, 10);
  return { base: RATE_PIVOT, asOf, provider: 'open.er-api.com', rates: toScaledRates(data.rates) };
}

export function parseFrankfurter(json: unknown): RateTable {
  const data = frankfurterSchema.parse(json);
  return { base: RATE_PIVOT, asOf: data.date, provider: 'frankfurter.app', rates: toScaledRates(data.rates) };
}
