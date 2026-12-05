import { getCurrency } from './currencies';
import { minorToDecimalString, type Money } from './money';

export type UiLanguage = 'en' | 'ar' | 'hi';

export interface FormatOptions {
  lang?: UiLanguage;
  /** 'symbol' (default) uses ₹/$/ر.س etc. where defined; 'code' always uses the ISO code. */
  display?: 'symbol' | 'code';
  /** Drop minor units when they are all zero (e.g. hero totals: "SAR 1,250"). */
  trimZeroMinor?: boolean;
  /** Force Indian (lakh/crore) grouping. Defaults to true for INR. */
  indianGrouping?: boolean;
}

/** Group an unsigned integer string: "1234567" → "1,234,567" or (Indian) "12,34,567". */
export function groupDigits(intPart: string, indian: boolean, sep = ','): string {
  if (intPart.length <= 3) return intPart;
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const size = indian ? 2 : 3;
  const groups: string[] = [];
  for (let i = rest.length; i > 0; i -= size) {
    groups.unshift(rest.slice(Math.max(0, i - size), i));
  }
  return [...groups, last3].join(sep);
}

/** Format a decimal number portion only: 100000.5 INR → "1,00,000.50". */
export function formatAmountNumber(m: Money, opts: FormatOptions = {}): string {
  const raw = minorToDecimalString(m.amountMinor, m.currency);
  const neg = raw.startsWith('-');
  const unsigned = neg ? raw.slice(1) : raw;
  const [intPart = '0', frac = ''] = unsigned.split('.');
  const indian = opts.indianGrouping ?? m.currency === 'INR';
  const grouped = groupDigits(intPart, indian);
  const showFrac = frac.length > 0 && !(opts.trimZeroMinor && /^0+$/.test(frac));
  return `${neg ? '-' : ''}${grouped}${showFrac ? '.' + frac : ''}`;
}

function isGlyphSymbol(symbol: string): boolean {
  return !/^[A-Za-z]+$/.test(symbol);
}

export function currencySymbol(code: string, lang: UiLanguage = 'en', display: 'symbol' | 'code' = 'symbol'): string {
  const info = getCurrency(code);
  if (display === 'code') return code;
  if (lang === 'ar') return info.symbolAr ?? info.symbol ?? code;
  return info.symbol ?? code;
}

/**
 * Format money for display.
 *   en: "SAR 49.00", "₹1,00,000.00", "$12.99", "KWD 1.250"
 *   ar: "49.00 ر.س", "1.250 د.ك"
 */
export function formatMoney(m: Money, opts: FormatOptions = {}): string {
  const lang = opts.lang ?? 'en';
  const num = formatAmountNumber(m, opts);
  const neg = num.startsWith('-');
  const unsigned = neg ? num.slice(1) : num;
  const sign = neg ? '-' : '';
  const symbol = currencySymbol(m.currency, lang, opts.display ?? 'symbol');

  if (lang === 'ar') return `${sign}${unsigned} ${symbol}`;
  if (isGlyphSymbol(symbol)) return `${sign}${symbol}${unsigned}`;
  return `${sign}${symbol} ${unsigned}`;
}

/** Screen-reader friendly: "49.00 Saudi Riyal". */
export function formatMoneySpoken(m: Money, lang: UiLanguage = 'en'): string {
  const info = getCurrency(m.currency);
  const name = lang === 'ar' ? (info.nameAr ?? info.name) : info.name;
  return `${minorToDecimalString(m.amountMinor, m.currency)} ${name}`;
}
