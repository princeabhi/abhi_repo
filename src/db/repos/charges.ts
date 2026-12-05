import type { Charge } from '@/domain/schemas';
import type { Db } from '../client';
import { chargeToRow, rowToCharge, type ChargeRow } from '../mappers';

export async function listCharges(db: Db, subscriptionId: string): Promise<Charge[]> {
  const rows = await db.getAllAsync<ChargeRow>(
    'SELECT * FROM charges WHERE subscription_id = ? ORDER BY date DESC',
    [subscriptionId],
  );
  return rows.map(rowToCharge);
}

export async function listAllCharges(db: Db): Promise<Charge[]> {
  const rows = await db.getAllAsync<ChargeRow>('SELECT * FROM charges ORDER BY date ASC');
  return rows.map(rowToCharge);
}

/** Insert, ignoring duplicates of the same source reference. */
export async function insertCharge(db: Db, charge: Charge): Promise<void> {
  const r = chargeToRow(charge);
  await db.runAsync(
    `INSERT OR IGNORE INTO charges
      (id, subscription_id, amount_minor, currency, date, tax_amount_minor, kind, source_ref)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [r.id, r.subscription_id, r.amount_minor, r.currency, r.date, r.tax_amount_minor, r.kind, r.source_ref],
  );
}
