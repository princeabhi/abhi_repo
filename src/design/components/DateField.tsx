import { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addMonths, daysInMonth, formatIsoDate, parseIsoDate, todayLocal, type IsoDate } from '@/lib/dates';
import { formatDate, formatMonthYear } from '@/i18n/formatDate';
import { useLanguage } from '@/i18n/useLanguage';
import { haptics } from '@/lib/haptics';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { IconButton } from './Button';
import { Icon } from './Icon';
import { Text } from './Text';

/** Build a 6×7 month grid (Sunday-first; null = padding). */
export function monthGrid(y: number, m: number): (number | null)[] {
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const total = daysInMonth(y, m);
  const cells: (number | null)[] = Array.from({ length: first }, () => null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export interface DateFieldProps {
  label: string;
  value: IsoDate | null;
  onChange: (date: IsoDate) => void;
  error?: string | null;
  hint?: string;
}

/** Date input with a lightweight in-app calendar (no native picker dependency). */
export function DateField({ label, value, onChange, error, hint }: DateFieldProps) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const initial = value ?? todayLocal();
  const [cursor, setCursor] = useState(() => parseIsoDate(initial));
  const cells = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor.y, cursor.m]);
  const today = todayLocal();
  const weekdays = useMemo(() => {
    // 2023-01-01 was a Sunday
    return Array.from({ length: 7 }, (_, i) => {
      try {
        return new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : lang, { weekday: 'narrow', timeZone: 'UTC' }).format(
          new Date(Date.UTC(2023, 0, 1 + i)),
        );
      } catch {
        return 'SMTWTFS'[i]!;
      }
    });
  }, [lang]);

  const shift = (months: number) => {
    const next = parseIsoDate(addMonths(formatIsoDate(cursor.y, cursor.m, 1), months));
    setCursor(next);
  };

  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? formatDate(value, lang) : t('date.pick')}`}
        onPress={() => {
          setCursor(parseIsoDate(value ?? todayLocal()));
          setOpen(true);
        }}
        style={{
          minHeight: 52,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: error ? palette.danger : palette.border,
          backgroundColor: palette.surface,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text variant="body" weight="medium" tone={value ? 'default' : 'subtle'}>
          {value ? formatDate(value, lang) : t('date.pick')}
        </Text>
        <Icon name="calendar-outline" size={20} tone="textMuted" />
      </Pressable>
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="subtle">
          {hint}
        </Text>
      ) : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={() => undefined}
            style={{
              backgroundColor: palette.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              padding: 16,
              paddingBottom: insets.bottom + 16,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <IconButton icon="chevron-back" label={t('date.prevMonth')} onPress={() => shift(-1)} />
              <Text variant="heading" accessibilityRole="header" accessibilityLiveRegion="polite">
                {formatMonthYear(cursor.y, cursor.m, lang)}
              </Text>
              <IconButton icon="chevron-forward" label={t('date.nextMonth')} onPress={() => shift(1)} />
            </View>
            <View style={{ flexDirection: 'row' }}>
              {weekdays.map((w, i) => (
                <View key={i} style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}>
                  <Text variant="caption" tone="subtle">
                    {w}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {cells.map((d, i) => {
                if (d === null) return <View key={i} style={{ width: `${100 / 7}%`, height: 44 }} />;
                const iso = formatIsoDate(cursor.y, cursor.m, d);
                const selected = iso === value;
                const isToday = iso === today;
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={formatDate(iso, lang)}
                    onPress={() => {
                      haptics.tap();
                      onChange(iso);
                      setOpen(false);
                    }}
                    style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: selected ? palette.primary : 'transparent',
                        borderWidth: isToday && !selected ? 1 : 0,
                        borderColor: palette.primaryText,
                      }}
                    >
                      <Text variant="label" weight={selected ? 'bold' : 'medium'} tone={selected ? 'onPrimary' : 'default'}>
                        {String(d)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
