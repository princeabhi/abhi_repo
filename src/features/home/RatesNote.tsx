import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Icon } from '@/design/components/Icon';
import { Text } from '@/design/components/Text';
import { formatDate } from '@/i18n/formatDate';
import { useLanguage } from '@/i18n/useLanguage';
import { useAppStore } from '@/stores/useAppStore';

/** "Rates as of …" label, offline state, and currencies excluded for lack of a rate. */
export function RatesNote({ usesConversion, excluded }: { usesConversion: boolean; excluded: string[] }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const rates = useAppStore((s) => s.rates);
  const fxStatus = useAppStore((s) => s.fxStatus);
  if (!usesConversion && !excluded.length) return null;

  const lines: string[] = [];
  if (!rates) lines.push(t('home.ratesMissing'));
  else {
    const date = formatDate(rates.table.asOf, lang);
    lines.push(fxStatus === 'offline' ? t('home.ratesOffline', { date }) : t('home.ratesAsOf', { date }));
  }
  if (excluded.length) lines.push(t('home.excluded', { codes: excluded.join(', ') }));

  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }} accessible>
      <Icon name={fxStatus === 'offline' || !rates ? 'cloud-offline-outline' : 'swap-horizontal'} size={14} tone="textSubtle" />
      <Text variant="caption" tone="subtle" style={{ flex: 1 }}>
        {lines.join(' · ')}
      </Text>
    </View>
  );
}
