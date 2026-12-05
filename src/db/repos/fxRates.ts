import { RATE_PIVOT, type RateTable } from '@/domain/money/fx';
import type { Db } from '../client';

interface FxRow {
  quote: string;
  rate_scaled: string;
  as_of: string;
  provider: string;
  fetched_at: string;
}

export interface StoredRates {
  table: RateTable;
  fetchedAt: string;
}

export async function loadRates(db: Db): Promise<StoredRates | null> {
  const rows = await db.getAllAsync<FxRow>(
    'SELECT quote, rate_scaled, as_of, provider, fetched_at FROM fx_rates WHERE base = ?',
    [RATE_PIVOT],
  );
  if (!rows.length) return null;
  const rates: Record<string, bigint> = {};
  let asOf = '';
  let fetchedAt = '';
  const providers = new Set<string>();
  for (const r of rows) {
    try {
      rates[r.quote] = BigInt(r.rate_scaled);
    } catch {
      continue;
    }
    // the table is as old as its oldest rate
    if (!asOf || r.as_of < asOf) asOf = r.as_of;
    if (!fetchedAt || r.fetched_at < fetchedAt) fetchedAt = r.fetched_at;
    providers.add(r.provider);
  }
  return {
    table: { base: RATE_PIVOT, asOf, provider: [...providers].sort().join(', '), rates },
    fetchedAt,
  };
}

/** Upsert rates. Rates absent from `table` keep their previous values (last known). */
export async function saveRates(db: Db, table: RateTable, fetchedAt: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [quote, rate] of Object.entries(table.rates)) {
      await db.runAsync(
        `INSERT INTO fx_rates (base, quote, rate_scaled, as_of, provider, fetched_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(base, quote) DO UPDATE SET
           rate_scaled = excluded.rate_scaled, as_of = excluded.as_of,
           provider = excluded.provider, fetched_at = excluded.fetched_at`,
        [RATE_PIVOT, quote, rate.toString(), table.asOf, table.provider, fetchedAt],
      );
    }
  });
}
