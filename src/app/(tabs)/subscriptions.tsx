import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Card } from '@/design/components/Card';
import { Chip } from '@/design/components/Chip';
import { EmptyState } from '@/design/components/EmptyState';
import { Divider } from '@/design/components/ListItem';
import { ScreenHeader } from '@/design/components/Screen';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { spendTotals } from '@/domain/insights';
import { formatMoney } from '@/domain/money/format';
import { STATUSES, type Subscription, type SubscriptionStatus } from '@/domain/schemas';
import { SubscriptionRow } from '@/features/subscriptions/SubscriptionRow';
import { useLanguage } from '@/i18n/useLanguage';
import { compareIsoDate } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/stores/useAppStore';

type Filter = 'all' | SubscriptionStatus;

const STATUS_ORDER: Record<SubscriptionStatus, number> = { active: 0, trial: 1, paused: 2, cancelled: 3 };

function dueDate(s: Subscription) {
  return s.status === 'trial' && s.trialEndDate ? s.trialEndDate : s.nextRenewalDate;
}

export default function SubscriptionsScreen() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const subscriptions = useAppStore((s) => s.subscriptions);
  const today = useAppStore((s) => s.today);
  const base = useAppStore((s) => s.settings.baseCurrency);
  const rates = useAppStore((s) => s.rates);
  const setStatus = useAppStore((s) => s.setStatus);
  const [filter, setFilter] = useState<Filter>('all');

  const data = useMemo(
    () =>
      subscriptions
        .filter((s) => filter === 'all' || s.status === filter)
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || compareIsoDate(dueDate(a), dueDate(b))),
    [subscriptions, filter],
  );
  const monthly = useMemo(() => spendTotals(subscriptions, base, rates?.table ?? null).monthly, [subscriptions, base, rates]);
  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: subscriptions.length, active: 0, trial: 0, paused: 0, cancelled: 0 };
    for (const s of subscriptions) c[s.status] += 1;
    return c;
  }, [subscriptions]);

  const header = (
    <View>
      <ScreenHeader
        title={t('subs.title')}
        subtitle={subscriptions.length ? t('subs.monthlyTotal', { amount: formatMoney(monthly, { lang, trimZeroMinor: true }) }) : undefined}
      />
      {subscriptions.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {(['all', ...STATUSES] as Filter[])
            .filter((f) => f === 'all' || counts[f] > 0)
            .map((f) => (
              <Chip
                key={f}
                label={`${f === 'all' ? t('subs.filterAll') : t(`status.${f}`)} · ${counts[f]}`}
                selected={filter === f}
                onPress={() => setFilter(f)}
              />
            ))}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <FlatList
        data={data}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 120 }}
        ListEmptyComponent={
          subscriptions.length === 0 ? (
            <EmptyState
              icon="albums-outline"
              title={t('empty.subsTitle')}
              body={t('empty.subsBody')}
              actionLabel={t('empty.cta')}
              onAction={() => router.push('/add')}
              footnote={t('empty.storeNote')}
            />
          ) : (
            <Text tone="muted" align="center" style={{ marginTop: 24 }}>
              {t('empty.noResults')}
            </Text>
          )
        }
        renderItem={({ item, index }) => (
          <Card
            padded={false}
            elevated={false}
            style={{
              overflow: 'hidden',
              borderRadius: 0,
              borderTopLeftRadius: index === 0 ? 20 : 0,
              borderTopRightRadius: index === 0 ? 20 : 0,
              borderBottomLeftRadius: index === data.length - 1 ? 20 : 0,
              borderBottomRightRadius: index === data.length - 1 ? 20 : 0,
              borderTopWidth: index === 0 ? 1 : 0,
              borderBottomWidth: index === data.length - 1 ? 1 : 0,
            }}
          >
            {index > 0 ? <Divider /> : null}
            <SubscriptionRow
              sub={item}
              today={today}
              onPress={() => router.push(`/subscription/${item.id}`)}
              onEdit={() => router.push({ pathname: '/subscription/edit', params: { id: item.id } })}
              onCancel={() => {
                haptics.success();
                void setStatus(item.id, 'cancelled');
              }}
            />
          </Card>
        )}
      />
    </View>
  );
}
