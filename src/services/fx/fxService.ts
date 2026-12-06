import type { RateTable } from '@/domain/money/fx';
import type { Db } from '@/db/client';
import { loadRates, saveRates, type StoredRates } from '@/db/repos/fxRates';
import { FRANKFURTER_URL, OPEN_ER_API_URL, parseFrankfurter, parseOpenErApi } from './providers';

export const FX_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type FxRefreshResult =
  | { status: 'fresh'; stored: StoredRates }
  | { status: 'updated'; stored: StoredRates }
  | { status: 'failed'; stored: StoredRates | null; error: string };

async function fetchJson(url: string, timeoutMs = 10_000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function isStale(stored: StoredRates | null, now: Date): boolean {
  if (!stored) return true;
  const fetched = Date.parse(stored.fetchedAt);
  return Number.isNaN(fetched) || now.getTime() - fetched > FX_MAX_AGE_MS;
}

/** Try the primary provider, then the fallback. Throws if both fail. */
export async function fetchLatestRates(fetcher: (url: string) => Promise<unknown> = fetchJson): Promise<RateTable> {
  const errors: string[] = [];
  try {
    return parseOpenErApi(await fetcher(OPEN_ER_API_URL));
  } catch (e) {
    errors.push(`open.er-api: ${String(e)}`);
  }
  try {
    return parseFrankfurter(await fetcher(FRANKFURTER_URL));
  } catch (e) {
    errors.push(`frankfurter: ${String(e)}`);
  }
  throw new Error(errors.join('; '));
}

/**
 * Refresh cached rates at most once per day. On failure the last known rates
 * remain in place (offline mode); the caller shows "rates as of".
 */
export async function refreshRatesIfStale(db: Db, opts: { force?: boolean; now?: Date } = {}): Promise<FxRefreshResult> {
  const now = opts.now ?? new Date();
  const current = await loadRates(db);
  if (!opts.force && current && !isStale(current, now)) return { status: 'fresh', stored: current };
  try {
    const table = await fetchLatestRates();
    await saveRates(db, table, now.toISOString());
    const stored = await loadRates(db);
    return { status: 'updated', stored: stored! };
  } catch (e) {
    return { status: 'failed', stored: current, error: String(e) };
  }
}
