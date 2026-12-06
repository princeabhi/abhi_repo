import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/design/components/Amount';
import { Avatar } from '@/design/components/Avatar';
import { Button, IconButton } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { Chip } from '@/design/components/Chip';
import { EmptyState } from '@/design/components/EmptyState';
import { Divider } from '@/design/components/ListItem';
import { SectionTitle } from '@/design/components/Screen';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { getDb } from '@/db/client';
import { listCharges } from '@/db/repos/charges';
import { monthlyEquivalent, yearlyEquivalent } from '@/domain/cycles';
import { convertRatio } from '@/domain/money/fx';
import { roundHalfEven } from '@/domain/money/money';
import { formatMoney } from '@/domain/money/format';
import type { Charge } from '@/domain/schemas';
import { cycleLabel, daysTone, relativeDays } from '@/features/subscriptions/labels';
import { formatDate } from '@/i18n/formatDate';
import { useLanguage } from '@/i18n/useLanguage';
import { diffDays } from '@/lib/dates';
import { useAppStore } from '@/stores/useAppStore';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 12, paddingHorizontal: 16, minHeight: 44 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text tone="muted">{label}</Text>
      <Text weight="semibold" style={{ flexShrink: 1, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

export default function SubscriptionDetailScreen() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sub = useAppStore((s) => s.subscriptions.find((x) => x.id === id));
  const base = useAppStore((s) => s.settings.baseCurrency);
  const rates = useAppStore((s) => s.rates);
  const today = useAppStore((s) => s.today);
  const setStatus = useAppStore((s) => s.setStatus);
  const [charges, setCharges] = useState<Charge[] | null>(null);

  useEffect(() => {
    let alive = true;
    if (!id) return;
    void getDb()
      .then((db) => listCharges(db, id))
      .then((c) => alive && setCharges(c))
      .catch(() => alive && setCharges([]));
    return () => {
      alive = false;
    };
  }, [id, sub?.updatedAt]);

  if (!sub) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top + 12 }}>
        <IconButton icon="chevron-back" label={t('common.back')} onPress={() => router.back()} />
        <EmptyState icon="help-circle-outline" title={t('empty.noResults')} />
      </View>
    );
  }

  const money = { amountMinor: sub.amountMinor, currency: sub.currency };
  const monthly = monthlyEquivalent(sub.amountMinor, sub.billingCycle, sub.customIntervalDays);
  const yearly = yearlyEquivalent(sub.amountMinor, sub.billingCycle, sub.customIntervalDays);
  const monthlyOrig = { amountMinor: roundHalfEven(monthly), currency: sub.currency };
  const yearlyOrig = { amountMinor: roundHalfEven(yearly), currency: sub.currency };
  const monthlyBase = sub.currency !== base ? convertRatio(monthly, sub.currency, base, rates?.table ?? null) : null;
  const due = sub.status === 'trial' && sub.trialEndDate ? sub.trialEndDate : sub.nextRenewalDate;
  const days = diffDays(today, due);
  const inactive = sub.status === 'cancelled' || sub.status === 'paused';

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingTop: insets.top + 4 }}>
        <IconButton icon="chevron-back" label={t('common.back')} onPress={() => router.back()} />
        <IconButton icon="create-outline" label={t('common.edit')} onPress={() => router.push({ pathname: '/subscription/edit', params: { id: sub.id } })} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }}>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <Avatar name={sub.name} color={sub.color} size={76} />
          <Text variant="title" align="center" accessibilityRole="header">
            {sub.name}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Chip label={t(`status.${sub.status}`)} tone={sub.status === 'active' ? 'success' : sub.status === 'trial' ? 'warning' : 'neutral'} />
            <Chip label={t(`category.${sub.category}`)} />
            {sub.isUnused ? <Chip label={t('detail.unusedFlag')} tone="danger" icon="moon-outline" /> : null}
          </View>
          <View style={{ alignItems: 'center', marginTop: 8 }}>
            <Amount value={money} variant="display" />
            <Text tone="muted">{cycleLabel(t, sub.billingCycle, sub.customIntervalDays)}</Text>
          </View>
        </View>

        <Card style={{ marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text variant="caption" tone="muted">
              {sub.status === 'trial' ? t('home.trialEnds') : t('detail.nextRenewal')}
            </Text>
            <Text variant="heading">{inactive ? t(`status.${sub.status}`) : formatDate(due, lang)}</Text>
          </View>
          {!inactive ? <Chip label={relativeDays(t, days)} tone={daysTone(days)} /> : null}
        </Card>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <Card style={{ flex: 1, gap: 4 }}>
            <Text variant="caption" tone="muted">
              {t('detail.monthly')}
            </Text>
            <Amount value={monthlyOrig} variant="heading" weight="bold" />
            {monthlyBase ? (
              <Text variant="caption" tone="subtle">
                {t('detail.inBase', { amount: formatMoney({ amountMinor: roundHalfEven(monthlyBase), currency: base }, { lang }), currency: base })}
              </Text>
            ) : null}
          </Card>
          <Card style={{ flex: 1, gap: 4 }}>
            <Text variant="caption" tone="muted">
              {t('detail.yearly')}
            </Text>
            <Amount value={yearlyOrig} variant="heading" weight="bold" />
          </Card>
        </View>

        <Card padded={false} style={{ marginTop: 12 }}>
          <Row label={t('detail.started')} value={formatDate(sub.startDate, lang)} />
          {sub.paymentMethodLabel ? (
            <>
              <Divider inset={16} />
              <Row label={t('detail.payment')} value={sub.paymentMethodLabel} />
            </>
          ) : null}
          {sub.planLabel ? (
            <>
              <Divider inset={16} />
              <Row label={t('form.planLabel')} value={sub.planLabel} />
            </>
          ) : null}
          <Divider inset={16} />
          <Row label={t('detail.source')} value={t(`source.${sub.source}`)} />
        </Card>

        {sub.notes ? (
          <>
            <SectionTitle>{t('detail.notes')}</SectionTitle>
            <Card>
              <Text>{sub.notes}</Text>
            </Card>
          </>
        ) : null}

        <SectionTitle>{t('detail.history')}</SectionTitle>
        <Card padded={false}>
          {charges === null ? null : charges.length === 0 ? (
            <View style={{ padding: 16 }}>
              <Text tone="muted">{t('detail.noHistory')}</Text>
            </View>
          ) : (
            charges.map((c, i) => (
              <View key={c.id}>
                {i > 0 ? <Divider inset={16} /> : null}
                <Row label={formatDate(c.date, lang)} value={formatMoney({ amountMinor: c.kind === 'refund' ? -c.amountMinor : c.amountMinor, currency: c.currency }, { lang })} />
              </View>
            ))
          )}
        </Card>

        <View style={{ marginTop: 24 }}>
          {sub.status === 'cancelled' || sub.status === 'paused' ? (
            <Button label={t('detail.reactivate')} variant="secondary" icon="refresh" fullWidth onPress={() => void setStatus(sub.id, 'active')} hapticStyle="success" />
          ) : (
            <Button label={t('detail.markCancelled')} variant="destructive" icon="close-circle-outline" fullWidth onPress={() => void setStatus(sub.id, 'cancelled')} hapticStyle="medium" />
          )}
        </View>
      </ScrollView>
    </View>
  );
}
