import type { Subscription } from '@/domain/schemas';
import type { Db } from '../client';
import { rowToSubscription, subscriptionToRow, type SubscriptionRow } from '../mappers';

const COLUMNS = [
  'id', 'name', 'category', 'amount_minor', 'currency', 'billing_cycle', 'custom_interval_days',
  'start_date', 'next_renewal_date', 'status', 'trial_end_date', 'payment_method_label', 'source',
  'confidence', 'notes', 'color', 'is_unused', 'merchant_key', 'plan_label', 'created_at', 'updated_at',
] as const satisfies readonly (keyof SubscriptionRow)[];

export interface LoadResult {
  subscriptions: Subscription[];
  /** Rows that failed validation (kept in DB, surfaced to the user rather than silently dropped). */
  invalidIds: string[];
}

export async function listSubscriptions(db: Db): Promise<LoadResult> {
  const rows = await db.getAllAsync<SubscriptionRow>(
    'SELECT * FROM subscriptions ORDER BY name COLLATE NOCASE',
  );
  const subscriptions: Subscription[] = [];
  const invalidIds: string[] = [];
  for (const r of rows) {
    try {
      subscriptions.push(rowToSubscription(r));
    } catch {
      invalidIds.push(r.id);
    }
  }
  return { subscriptions, invalidIds };
}

export async function upsertSubscription(db: Db, sub: Subscription): Promise<void> {
  const row = subscriptionToRow(sub);
  const placeholders = COLUMNS.map(() => '?').join(', ');
  const updates = COLUMNS.filter((c) => c !== 'id' && c !== 'created_at')
    .map((c) => `${c} = excluded.${c}`)
    .join(', ');
  await db.runAsync(
    `INSERT INTO subscriptions (${COLUMNS.join(', ')}) VALUES (${placeholders})
     ON CONFLICT(id) DO UPDATE SET ${updates}`,
    COLUMNS.map((c) => row[c]),
  );
}

export async function upsertMany(db: Db, subs: readonly Subscription[]): Promise<void> {
  if (!subs.length) return;
  await db.withTransactionAsync(async () => {
    for (const s of subs) await upsertSubscription(db, s);
  });
}

export async function deleteSubscription(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM subscriptions WHERE id = ?', [id]);
}
