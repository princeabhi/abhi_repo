import { router } from 'expo-router';
import { MotiView } from 'moti';
import { useCallback, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/design/components/Amount';
import { Avatar } from '@/design/components/Avatar';
import { Card, PressableCard } from '@/design/components/Card';
import { Chip } from '@/design/components/Chip';
import { EmptyState } from '@/design/components/EmptyState';
import { GlassCard } from '@/design/components/GlassCard';
import { Icon, type IconName } from '@/design/components/Icon';
import { Divider } from '@/design/components/ListItem';
import { Screen, SectionTitle } from '@/design/components/Screen';
import { Text } from '@/design/components/Text';
import { timing } from '@/design/motion';
import { useTheme } from '@/design/theme';
import { RatesNote } from '@/features/home/RatesNote';
import { useDashboard } from '@/features/home/useDashboard';
import { daysTone, relativeDays } from '@/features/subscriptions/labels';
import { formatMoney } from '@/domain/money/format';
import { formatDate } from '@/i18n/formatDate';
import { useLanguage } from '@/i18n/useLanguage';
import { useAppStore } from '@/stores/useAppStore';

function StatTile({ icon, label, children, delay }: { icon: IconName; label: string; children: React.ReactNode; delay: number }) {
  return (
    <MotiView from={{ opacity: 0, translateY: 8 }} animate={{ opacity: 1, translateY: 0 }} transition={timing(350, { delay })} style={{ flex: 1 }}>
      <Card style={{ minHeight: 104, justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={icon} size={16} tone="textMuted" />
          <Text variant="caption" tone="muted">
            {label}
          </Text>
        </View>
        {children}
      </Card>
    </MotiView>
  );
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { palette } = useTheme();
  const d = useDashboard();
  const refreshRates = useAppStore((s) => s.refreshRates);
  const reload = useAppStore((s) => s.reload);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([reload(), refreshRates(true)]);
    setRefreshing(false);
  }, [reload, refreshRates]);

  if (d.subscriptions.length === 0) {
    return (
      <Screen title={t('app.name')} subtitle={t('app.tagline')}>
        <EmptyState
          icon="sparkles"
          title={t('empty.homeTitle')}
          body={t('empty.homeBody')}
          actionLabel={t('empty.cta')}
          onAction={() => router.push('/add')}
          footnote={t('empty.storeNote')}
        />
      </Screen>
    );
  }

  const next = d.nextItem;

  return (
    <Screen
      title={t('app.name')}
      subtitle={formatDate(d.today, lang)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.textMuted} />}
    >
      <GlassCard accessibilityRole="summary">
        <Text variant="label" tone="muted">
          {t('home.thisMonth')}
        </Text>
        <Amount value={d.totals.monthly} variant="display" countUp format={{ trimZeroMinor: true }} style={{ marginTop: 4 }} adjustsFontSizeToFit numberOfLines={1} />
        <Text variant="label" tone="muted" tabular style={{ marginTop: 6 }}>
          {t('home.perYear', { amount: formatMoney(d.totals.yearly, { lang, trimZeroMinor: true }) })}
        </Text>
        <View style={{ marginTop: 14 }}>
          <RatesNote usesConversion={d.usesConversion} excluded={d.totals.unconvertedCurrencies} />
        </View>
      </GlassCard>

      {next ? (
        <>
          <SectionTitle>{next.kind === 'trial_end' ? t('home.trialEnds') : t('home.nextRenewal')}</SectionTitle>
          <PressableCard
            onPress={() => router.push(`/subscription/${next.subscription.id}`)}
            accessibilityLabel={`${next.subscription.name}, ${relativeDays(t, next.daysUntil)}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
          >
            <Avatar name={next.subscription.name} color={next.subscription.color} size={52} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="heading" numberOfLines={1}>
                {next.subscription.name}
              </Text>
              <Text variant="caption" tone="muted">
                {formatDate(next.date, lang)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Amount value={{ amountMinor: next.subscription.amountMinor, currency: next.subscription.currency }} variant="heading" />
              <Chip label={relativeDays(t, next.daysUntil)} tone={daysTone(next.daysUntil)} />
            </View>
          </PressableCard>
        </>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        <StatTile icon="checkmark-circle-outline" label={t('home.statActive')} delay={0}>
          <Text variant="title" tabular>
            {String(d.stats.activeCount)}
          </Text>
        </StatTile>
        <StatTile icon="hourglass-outline" label={t('home.statTrials')} delay={60}>
          <Text variant="title" tabular tone={d.stats.trialCount > 0 ? 'warning' : 'default'}>
            {String(d.stats.trialCount)}
          </Text>
        </StatTile>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
        <StatTile icon="calendar-outline" label={t('home.statYearly')} delay={120}>
          <Amount value={d.totals.yearly} variant="heading" weight="bold" format={{ trimZeroMinor: true }} adjustsFontSizeToFit numberOfLines={1} />
        </StatTile>
        <StatTile icon="pricetag-outline" label={t('home.statTopCategory')} delay={180}>
          <Text variant="heading" numberOfLines={2}>
            {d.stats.topCategory ? t(`category.${d.stats.topCategory}`) : t('home.none')}
          </Text>
        </StatTile>
      </View>

      <SectionTitle>{t('home.upcoming')}</SectionTitle>
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {d.upcoming.length === 0 ? (
          <View style={{ padding: 16 }}>
            <Text tone="muted">{t('home.noUpcoming')}</Text>
          </View>
        ) : (
          d.upcoming.slice(0, 8).map((item, i) => (
            <View key={`${item.subscription.id}-${item.kind}`}>
              {i > 0 ? <Divider /> : null}
              <PressableCard
                elevated={false}
                onPress={() => router.push(`/subscription/${item.subscription.id}`)}
                accessibilityLabel={`${item.subscription.name}, ${formatDate(item.date, lang)}, ${relativeDays(t, item.daysUntil)}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 0, borderWidth: 0 }}
              >
                <Avatar name={item.subscription.name} color={item.subscription.color} size={40} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text weight="semibold" numberOfLines={1}>
                    {item.subscription.name}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {item.kind === 'trial_end' ? t('subs.trialEndsOn', { date: formatDate(item.date, lang, { withYear: false }) }) : formatDate(item.date, lang, { withYear: false })}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Amount value={{ amountMinor: item.subscription.amountMinor, currency: item.subscription.currency }} weight="bold" />
                  <Chip label={relativeDays(t, item.daysUntil)} tone={item.kind === 'trial_end' && item.daysUntil <= 3 ? 'warning' : daysTone(item.daysUntil)} />
                </View>
              </PressableCard>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}
