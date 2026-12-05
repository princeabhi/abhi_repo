import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { currencyPickerList, FIRST_CLASS_CURRENCIES, getCurrency, type CurrencyInfo } from '@/domain/money/currencies';
import { currencySymbol } from '@/domain/money/format';
import { useLanguage } from '@/i18n/useLanguage';
import { haptics } from '@/lib/haptics';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { IconButton } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

type Row = { type: 'header'; title: string } | { type: 'currency'; info: CurrencyInfo };

function currencyName(info: CurrencyInfo, lang: string): string {
  return lang === 'ar' && info.nameAr ? info.nameAr : info.name;
}

export function filterCurrencies(list: CurrencyInfo[], query: string): CurrencyInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.nameAr ?? '').includes(query.trim()),
  );
}

export function CurrencyPickerModal({
  visible,
  selected,
  onSelect,
  onClose,
  title,
}: {
  visible: boolean;
  selected: string;
  onSelect: (code: string) => void;
  onClose: () => void;
  title?: string;
}) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { palette, font, isRTL } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const all = useMemo(() => currencyPickerList(), []);

  const rows = useMemo<Row[]>(() => {
    const filtered = filterCurrencies(all, query);
    if (query.trim()) return filtered.map((info) => ({ type: 'currency', info }));
    const firstSet = new Set<string>(FIRST_CLASS_CURRENCIES);
    return [
      { type: 'header', title: t('currency.popular') },
      ...filtered.filter((c) => firstSet.has(c.code)).map((info) => ({ type: 'currency' as const, info })),
      { type: 'header', title: t('currency.all') },
      ...filtered.filter((c) => !firstSet.has(c.code)).map((info) => ({ type: 'currency' as const, info })),
    ];
  }, [all, query, t]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 }}>
          <View style={{ width: 44 }} />
          <Text variant="heading" accessibilityRole="header">
            {title ?? t('currency.title')}
          </Text>
          <IconButton icon="close" label={t('common.close')} onPress={onClose} />
        </View>
        <View
          style={{
            margin: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            backgroundColor: palette.surface,
            borderRadius: radius.button,
            paddingHorizontal: 12,
            minHeight: 48,
          }}
        >
          <Icon name="search" size={18} tone="textSubtle" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('currency.search')}
            placeholderTextColor={palette.textSubtle}
            autoCorrect={false}
            autoCapitalize="characters"
            accessibilityLabel={t('currency.search')}
            style={{ flex: 1, color: palette.text, fontFamily: font('medium'), fontSize: 16, textAlign: isRTL ? 'right' : 'left' }}
          />
        </View>
        <FlatList
          data={rows}
          keyExtractor={(r, i) => (r.type === 'header' ? `h-${i}` : r.info.code)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={
            <Text tone="muted" align="center" style={{ marginTop: 32 }}>
              {t('empty.noResults')}
            </Text>
          }
          renderItem={({ item }) => {
            if (item.type === 'header') {
              return (
                <Text variant="caption" tone="subtle" weight="semibold" style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 }}>
                  {item.title.toUpperCase()}
                </Text>
              );
            }
            const c = item.info;
            const isSel = c.code === selected;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${c.code}, ${currencyName(c, lang)}`}
                onPress={() => {
                  haptics.tap();
                  onSelect(c.code);
                  setQuery('');
                  onClose();
                }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 56,
                  paddingHorizontal: 20,
                  backgroundColor: pressed ? palette.surface2 : 'transparent',
                })}
              >
                <View style={{ width: 52 }}>
                  <Text variant="label" weight="bold">
                    {c.code}
                  </Text>
                </View>
                <Text variant="body" tone="muted" style={{ flex: 1 }} numberOfLines={1}>
                  {currencyName(c, lang)}
                </Text>
                <Text variant="label" tone="subtle">
                  {currencySymbol(c.code, lang) !== c.code ? currencySymbol(c.code, lang) : ''}
                </Text>
                {isSel ? <Icon name="checkmark-circle" size={22} tone="primaryText" /> : null}
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

/** Field that shows the selected currency and opens the picker. */
export function CurrencyField({ label, value, onChange }: { label: string; value: string; onChange: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const { palette } = useTheme();
  const lang = useLanguage();
  const info = getCurrency(value);
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value} ${currencyName(info, lang)}`}
        onPress={() => setOpen(true)}
        style={{
          minHeight: 52,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.surface,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <Text variant="body" weight="semibold">
          {value}
        </Text>
        <Icon name="chevron-down" size={18} tone="textMuted" />
      </Pressable>
      <CurrencyPickerModal visible={open} selected={value} onSelect={onChange} onClose={() => setOpen(false)} title={label} />
    </View>
  );
}
