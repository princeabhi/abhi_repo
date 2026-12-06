import { minorDigits } from './currencies';
import { decimalStringToScaled, mulRatio, ratio, roundHalfEven, type Ratio } from './money';

/** FX rates are stored as integers: units of quote currency per 1 USD × 10^12. */
export const RATE_SCALE = 12;
export const RATE_PIVOT = 'USD';

export interface RateTable {
  /** Always USD; cross rates go through it. */
  base: typeof RATE_PIVOT;
  /** ISO date (YYYY-MM-DD) the provider published these rates for. */
  asOf: string;
  provider: string;
  /** quote currency → scaled rate (quote per 1 USD × 10^12). */
  rates: Readonly<Record<string, bigint>>;
}

/** Build a scaled rate from a provider's JSON number/string without float math. */
export function scaleRate(value: number | string): bigint {
  const str = typeof value === 'number' ? String(value) : value;
  const scaled = decimalStringToScaled(str, RATE_SCALE);
  if (scaled <= 0n) throw new Error(`Invalid FX rate: ${str}`);
  return scaled;
}

/**
 * Re-base rates published against some other base (e.g. EUR) to USD.
 * `rates` must contain both `base` (implicitly 1) and USD.
 */
export function rebaseToUsd(base: string, rates: Record<string, bigint>): Record<string, bigint> {
  const one = 10n ** BigInt(RATE_SCALE);
  const all: Record<string, bigint> = { ...rates, [base]: one };
  const usd = all[RATE_PIVOT];
  if (!usd) throw new Error('Cannot rebase: USD rate missing');
  const out: Record<string, bigint> = {};
  for (const [code, r] of Object.entries(all)) {
    // quote per USD = (quote per base) / (USD per base)
    out[code] = (r * one + usd / 2n) / usd;
  }
  out[RATE_PIVOT] = one;
  return out;
}

export function hasRate(table: RateTable | null, code: string): boolean {
  if (code === RATE_PIVOT) return true;
  return !!table && table.rates[code] !== undefined;
}

function rateOf(table: RateTable | null, code: string): bigint | undefined {
  if (code === RATE_PIVOT) return 10n ** BigInt(RATE_SCALE);
  return table?.rates[code];
}

/**
 * Convert an exact amount (in minor units of `from`) into minor units of `to`.
 * Returns null when a rate is unavailable — callers must surface that rather
 * than guessing.
 *
 *   toMinor = fromMinor × rate(to) × 10^digits(to) / (rate(from) × 10^digits(from))
 */
export function convertRatio(
  amountMinor: Ratio,
  from: string,
  to: string,
  table: RateTable | null,
): Ratio | null {
  if (from === to) return amountMinor;
  const rFrom = rateOf(table, from);
  const rTo = rateOf(table, to);
  if (!rFrom || !rTo) return null;
  const factor = ratio(
    rTo * 10n ** BigInt(minorDigits(to)),
    rFrom * 10n ** BigInt(minorDigits(from)),
  );
  return mulRatio(amountMinor, factor);
}

export function convertMinor(
  amountMinor: number,
  from: string,
  to: string,
  table: RateTable | null,
): number | null {
  const r = convertRatio(ratio(amountMinor), from, to, table);
  return r ? roundHalfEven(r) : null;
}
