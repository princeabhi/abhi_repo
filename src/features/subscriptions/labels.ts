import type { TFunction } from 'i18next';
import type { BillingCycle } from '@/domain/cycles';
import type { ChipTone } from '@/design/components/Chip';

export function cycleLabel(t: TFunction, cycle: BillingCycle, customDays?: number | null): string {
  if (cycle === 'custom') return t('cycle.everyNDays', { count: customDays ?? 0 });
  return t(`cycle.${cycle}`);
}

export function perCycleSuffix(t: TFunction, cycle: BillingCycle, customDays?: number | null): string {
  switch (cycle) {
    case 'weekly':
      return t('cycle.perWeek');
    case 'monthly':
      return t('cycle.perMonth');
    case 'quarterly':
      return t('cycle.perQuarter');
    case 'yearly':
      return t('cycle.perYear');
    case 'custom':
      return t('cycle.perCustom', { count: customDays ?? 0 });
  }
}

export function relativeDays(t: TFunction, days: number): string {
  if (days === 0) return t('common.today');
  if (days === 1) return t('common.tomorrow');
  if (days === -1) return t('common.yesterday');
  return days > 0 ? t('common.inDays', { count: days }) : t('common.daysAgo', { count: -days });
}

export function daysTone(days: number): ChipTone {
  if (days < 0) return 'danger';
  if (days <= 3) return 'warning';
  return 'neutral';
}
