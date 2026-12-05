import { minorDigits } from './currencies';

/**
 * Money is always an integer number of minor units plus an ISO 4217 code.
 * No floating-point arithmetic is ever performed on amounts.
 */
export interface Money {
  amountMinor: number;
  currency: string;
}

/**
 * Exact rational number (n / d) used for normalization and FX so that
 * rounding happens once, at display time.
 */
export interface Ratio {
  n: bigint;
  d: bigint;
}

export function money(amountMinor: number, currency: string): Money {
  assertSafeInteger(amountMinor);
  return { amountMinor, currency };
}

export function assertSafeInteger(value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Amount must be a safe integer of minor units, got ${value}`);
  }
}

export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) throw new Error('Cannot add different currencies');
  return money(a.amountMinor + b.amountMinor, a.currency);
}

export function compareMoney(a: Money, b: Money): number {
  if (a.currency !== b.currency) throw new Error('Cannot compare different currencies');
  return a.amountMinor - b.amountMinor;
}

// ---------------------------------------------------------------------------
// Ratios
// ---------------------------------------------------------------------------

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y) [x, y] = [y, x % y];
  return x;
}

export function ratio(n: bigint | number, d: bigint | number = 1n): Ratio {
  let nn = BigInt(n);
  let dd = BigInt(d);
  if (dd === 0n) throw new Error('Division by zero');
  if (dd < 0n) {
    nn = -nn;
    dd = -dd;
  }
  const g = gcd(nn, dd) || 1n;
  return { n: nn / g, d: dd / g };
}

export const ZERO: Ratio = { n: 0n, d: 1n };

export function addRatio(a: Ratio, b: Ratio): Ratio {
  return ratio(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function mulRatio(a: Ratio, b: Ratio): Ratio {
  return ratio(a.n * b.n, a.d * b.d);
}

/** Banker's rounding (round half to even) of a ratio to a bigint. */
export function roundHalfEvenBig(r: Ratio): bigint {
  const { n, d } = r;
  const neg = n < 0n;
  const absN = neg ? -n : n;
  let q = absN / d;
  const rem = absN % d;
  const twice = rem * 2n;
  if (twice > d || (twice === d && q % 2n === 1n)) q += 1n;
  return neg ? -q : q;
}

/** Banker's rounding of a ratio to a safe integer (minor units). */
export function roundHalfEven(r: Ratio): number {
  const num = Number(roundHalfEvenBig(r));
  assertSafeInteger(num);
  return num;
}

// ---------------------------------------------------------------------------
// Parsing user input
// ---------------------------------------------------------------------------

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/** Convert Arabic-Indic / Persian digits and separators to ASCII. */
export function normalizeDigits(input: string): string {
  let out = '';
  for (const ch of input) {
    const a = ARABIC_INDIC.indexOf(ch);
    const p = PERSIAN.indexOf(ch);
    if (a >= 0) out += String(a);
    else if (p >= 0) out += String(p);
    else if (ch === '٫') out += '.'; // Arabic decimal separator
    else if (ch === '٬' || ch === '،') out += ','; // Arabic thousands separator / comma
    else out += ch;
  }
  return out;
}

/**
 * Parse a user-entered decimal amount ("1,234.50", "١٢٫٥٠", "1,00,000") into
 * integer minor units for the given currency. Returns null when invalid or
 * when it has more decimals than the currency allows.
 */
export function parseAmountToMinor(input: string, currency: string): number | null {
  const digits = minorDigits(currency);
  const cleaned = normalizeDigits(input).replace(/[\s,  ]/g, '').trim();
  if (!/^\d+(\.\d*)?$/.test(cleaned) && !/^\.\d+$/.test(cleaned)) return null;
  const [intPart = '0', fracPart = ''] = cleaned.split('.');
  if (fracPart.length > digits) return null;
  const minorStr = (intPart || '0') + fracPart.padEnd(digits, '0');
  const value = Number(BigInt(minorStr));
  return Number.isSafeInteger(value) ? value : null;
}

/** Convert minor units to a plain decimal string with full minor digits ("12.500"). */
export function minorToDecimalString(amountMinor: number, currency: string): string {
  const digits = minorDigits(currency);
  const neg = amountMinor < 0;
  const abs = String(Math.abs(amountMinor)).padStart(digits + 1, '0');
  const intPart = digits ? abs.slice(0, abs.length - digits) : abs;
  const frac = digits ? abs.slice(abs.length - digits) : '';
  return `${neg ? '-' : ''}${intPart}${digits ? '.' + frac : ''}`;
}

/**
 * Parse a decimal number string (possibly in exponent notation, as produced by
 * JSON number serialization) into a scaled bigint: value × 10^scale, rounded
 * half-even. Used for FX rates so floats never enter the math.
 */
export function decimalStringToScaled(value: string, scale: number): bigint {
  const s = value.trim().toLowerCase();
  const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/.exec(s);
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) throw new Error(`Invalid decimal: ${value}`);
  const sign = m[1] === '-' ? -1n : 1n;
  const intDigits = m[2] ?? '';
  const fracDigits = m[3] ?? '';
  const exp = Number(m[4] ?? '0') + scale;
  const digits = BigInt((intDigits + fracDigits) || '0');
  // value = digits × 10^(exp - fracDigits.length)
  const shift = exp - fracDigits.length;
  if (shift >= 0) return sign * digits * 10n ** BigInt(shift);
  return sign * roundHalfEvenBig(ratio(digits, 10n ** BigInt(-shift)));
}
