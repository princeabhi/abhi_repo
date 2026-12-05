import Constants from 'expo-constants';
import { reloadAppAsync } from 'expo';
import { useState } from 'react';
import { Alert, I18nManager, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { CurrencyPickerModal } from '@/design/components/CurrencyPicker';
import { Icon } from '@/design/components/Icon';
import { Divider, ListItem } from '@/design/components/ListItem';
import { Screen, SectionTitle } from '@/design/components/Screen';
import { SegmentedControl } from '@/design/components/SegmentedControl';
import { Text } from '@/design/components/Text';
import { getCurrency } from '@/domain/money/currencies';
import type { LanguagePref, ThemePref } from '@/domain/schemas';
import { formatDate } from '@/i18n/formatDate';
import { applyLayoutDirection, isRtlLanguage, resolveLanguage } from '@/i18n';
import { useLanguage } from '@/i18n/useLanguage';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/stores/useAppStore';

const LANGUAGE_OPTIONS: { value: LanguagePref; label: string }[] = [
  { value: 'system', label: 'settings.languageSystem' },
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'العربية' },
  { value: 'hi', label: 'हिन्दी' },
];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const lang = useLanguage();
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const rates = useAppStore((s) => s.rates);
  const fxStatus = useAppStore((s) => s.fxStatus);
  const refreshRates = useAppStore((s) => s.refreshRates);
  const [currencyOpen, setCurrencyOpen] = useState(false);

  const base = getCurrency(settings.baseCurrency);

  const changeLanguage = async (pref: LanguagePref) => {
    // Decide before saving: the root layout re-applies direction as soon as settings change.
    const needsReload = I18nManager.isRTL !== isRtlLanguage(resolveLanguage(pref));
    await updateSettings({ language: pref });
    applyLayoutDirection(resolveLanguage(pref));
    if (needsReload) {
      Alert.alert(t('settings.restartTitle'), t('settings.restartBody'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('settings.restartNow'), onPress: () => void reloadAppAsync() },
      ]);
    }
  };

  const onRefresh = async () => {
    const status = await refreshRates(true);
    if (status === 'ok') haptics.success();
    else haptics.warning();
    Alert.alert(status === 'ok' ? t('settings.refreshed') : t('settings.refreshFailed'));
  };

  return (
    <Screen title={t('settings.title')}>
      <SectionTitle>{t('settings.general')}</SectionTitle>
      <Card padded={false}>
        <ListItem
          leading={<Icon name="cash-outline" tone="textMuted" />}
          title={t('settings.baseCurrency')}
          subtitle={`${base.code} · ${lang === 'ar' ? (base.nameAr ?? base.name) : base.name}`}
          onPress={() => setCurrencyOpen(true)}
          showChevron
        />
      </Card>
      <Text variant="caption" tone="subtle" style={{ marginTop: 8, paddingHorizontal: 4 }}>
        {t('currency.baseHint')}
      </Text>

      <SectionTitle>{t('settings.theme')}</SectionTitle>
      <SegmentedControl<ThemePref>
        accessibilityLabel={t('settings.theme')}
        segments={[
          { value: 'system', label: t('settings.themeSystem') },
          { value: 'dark', label: t('settings.themeDark') },
          { value: 'light', label: t('settings.themeLight') },
        ]}
        value={settings.theme}
        onChange={(v) => void updateSettings({ theme: v })}
      />

      <SectionTitle>{t('settings.language')}</SectionTitle>
      <Card padded={false}>
        {LANGUAGE_OPTIONS.map((o, i) => (
          <View key={o.value}>
            {i > 0 ? <Divider inset={16} /> : null}
            <ListItem
              title={o.value === 'system' ? t(o.label) : o.label}
              trailing={settings.language === o.value ? <Icon name="checkmark" tone="primaryText" /> : undefined}
              onPress={() => void changeLanguage(o.value)}
              accessibilityLabel={o.value === 'system' ? t(o.label) : o.label}
            />
          </View>
        ))}
      </Card>

      <SectionTitle>{t('settings.fxRates')}</SectionTitle>
      <Card style={{ gap: 12 }}>
        <Text variant="caption" tone="muted">
          {t('settings.fxRatesBody')}
        </Text>
        {rates ? (
          <Text variant="label">
            {(fxStatus === 'offline' ? t('home.ratesOffline', { date: formatDate(rates.table.asOf, lang) }) : t('home.ratesAsOf', { date: formatDate(rates.table.asOf, lang) })) + ` · ${rates.table.provider}`}
          </Text>
        ) : (
          <Text variant="label" tone="warning">
            {t('home.ratesMissing')}
          </Text>
        )}
        <Button label={t('settings.refreshRates')} variant="secondary" icon="refresh" loading={fxStatus === 'loading'} onPress={() => void onRefresh()} />
      </Card>

      <SectionTitle>{t('settings.about')}</SectionTitle>
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="shield-checkmark-outline" tone="accentText" size={20} />
          <Text weight="semibold">{t('settings.privacyNote')}</Text>
        </View>
        <Text variant="caption" tone="subtle">
          {t('settings.version', { version: Constants.expoConfig?.version ?? '—' })}
        </Text>
      </Card>

      <CurrencyPickerModal
        visible={currencyOpen}
        selected={settings.baseCurrency}
        title={t('currency.baseTitle')}
        onClose={() => setCurrencyOpen(false)}
        onSelect={(code) => {
          haptics.success();
          void updateSettings({ baseCurrency: code });
        }}
      />
    </Screen>
  );
}
