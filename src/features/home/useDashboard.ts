import { useMemo } from 'react';
import { byCategory, byCurrency, dashboardStats, spendTotals, upcoming } from '@/domain/insights';
import { compareIsoDate } from '@/lib/dates';
import { useAppStore } from '@/stores/useAppStore';

export function useDashboard() {
  const subscriptions = useAppStore((s) => s.subscriptions);
  const base = useAppStore((s) => s.settings.baseCurrency);
  const rates = useAppStore((s) => s.rates);
  const today = useAppStore((s) => s.today);

  return useMemo(() => {
    const table = rates?.table ?? null;
    const totals = spendTotals(subscriptions, base, table);
    const next30 = upcoming(subscriptions, today, 30);
    const nextAny =
      next30[0] ??
      upcoming(subscriptions, today, 400).sort((a, b) => compareIsoDate(a.date, b.date))[0] ??
      null;
    const foreign = subscriptions.some((s) => s.currency !== base && s.status === 'active');
    return {
      subscriptions,
      base,
      today,
      totals,
      upcoming: next30,
      nextItem: nextAny,
      stats: dashboardStats(subscriptions, base, table),
      categories: byCategory(subscriptions, base, table),
      currencies: byCurrency(subscriptions, base, table),
      ratesAsOf: rates?.table.asOf ?? null,
      usesConversion: foreign,
    };
  }, [subscriptions, base, rates, today]);
}
