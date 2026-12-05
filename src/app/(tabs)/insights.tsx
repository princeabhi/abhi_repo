import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/design/components/Amount';
import { Card } from '@/design/components/Card';
import { EmptyState } from '@/design/components/EmptyState';
import { Screen, SectionTitle } from '@/design/components/Screen';
import { Text } from '@/design/components/Text';
import { getCurrency } from '@/domain/money/currencies';
import { RatesNote } from '@/features/home/RatesNote';
import { useDashboard } from '@/features/home/useDashboard';
import { BreakdownBars } from '@/features/insights/BreakdownBars';
import { useLanguage } from '@/i18n/useLanguage';

export default function InsightsScreen() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const d = useDashboard();

  if (d.totals.includedCount === 0) {
    return (
      <Screen title={t('tabs.insights')}>
        <EmptyState icon="pie-chart-outline" title={t('empty.insightsTitle')} body={t('empty.insightsBody')} actionLabel={t('empty.cta')} onAction={() => router.push('/add')} />
      </Screen>
    );
  }

  return (
    <Screen title={t('tabs.insights')}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text variant="caption" tone="muted">
            {t('detail.monthly')}
          </Text>
          <Amount value={d.totals.monthly} variant="heading" weight="bold" format={{ trimZeroMinor: true }} adjustsFontSizeToFit numberOfLines={1} />
        </Card>
        <Card style={{ flex: 1, gap: 4 }}>
          <Text variant="caption" tone="muted">
            {t('detail.yearly')}
          </Text>
          <Amount value={d.totals.yearly} variant="heading" weight="bold" format={{ trimZeroMinor: true }} adjustsFontSizeToFit numberOfLines={1} />
        </Card>
      </View>

      <SectionTitle>{t('form.category')}</SectionTitle>
      <Card>
        <BreakdownBars rows={d.categories} labelOf={(k) => t(`category.${k}`)} />
      </Card>

      <SectionTitle>{t('form.currency')}</SectionTitle>
      <Card>
        <BreakdownBars rows={d.currencies} labelOf={(k) => `${k} · ${lang === 'ar' ? (getCurrency(k).nameAr ?? getCurrency(k).name) : getCurrency(k).name}`} />
      </Card>

      <View style={{ marginTop: 16 }}>
        <RatesNote usesConversion={d.usesConversion} excluded={d.totals.unconvertedCurrencies} />
      </View>
    </Screen>
  );
}
