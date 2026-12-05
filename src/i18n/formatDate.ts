import { parseIsoDate, type IsoDate } from '@/lib/dates';
import type { UiLanguage } from '@/domain/money/format';

const LOCALE: Record<UiLanguage, string> = { en: 'en-GB', ar: 'ar-SA-u-nu-latn-ca-gregory', hi: 'hi-IN' };

/** "12 Dec 2026" (en) — locale-aware but always Gregorian with Latin digits. */
export function formatDate(date: IsoDate, lang: UiLanguage, opts: { withYear?: boolean } = {}): string {
  const { y, m, d } = parseIsoDate(date);
  const dt = new Date(Date.UTC(y, m - 1, d));
  try {
    return new Intl.DateTimeFormat(LOCALE[lang], {
      day: 'numeric',
      month: 'short',
      ...(opts.withYear === false ? {} : { year: 'numeric' }),
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return date;
  }
}

export function formatMonthYear(y: number, m: number, lang: UiLanguage): string {
  const dt = new Date(Date.UTC(y, m - 1, 1));
  try {
    return new Intl.DateTimeFormat(LOCALE[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(dt);
  } catch {
    return `${y}-${String(m).padStart(2, '0')}`;
  }
}
