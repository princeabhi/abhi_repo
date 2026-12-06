import { MotiView } from 'moti';
import { View } from 'react-native';
import { Amount } from '@/design/components/Amount';
import { Text } from '@/design/components/Text';
import { timing } from '@/design/motion';
import { useTheme } from '@/design/theme';
import { gradient } from '@/design/tokens';
import type { BreakdownRow } from '@/domain/insights';

/** Horizontal share bars for a breakdown (category / currency). */
export function BreakdownBars<K extends string>({ rows, labelOf }: { rows: BreakdownRow<K>[]; labelOf: (k: K) => string }) {
  const { palette } = useTheme();
  return (
    <View style={{ gap: 14 }}>
      {rows.map((r, i) => {
        const pct = Math.round(r.share * 100);
        return (
          <View key={r.key} accessible accessibilityLabel={`${labelOf(r.key)}, ${pct}%`} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
                {labelOf(r.key)}
              </Text>
              <Amount value={r.monthly} variant="label" weight="semibold" />
              <Text variant="label" tone="subtle" tabular style={{ width: 44, textAlign: 'right' }}>
                {`${pct}%`}
              </Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: palette.surface2, overflow: 'hidden' }}>
              <MotiView
                from={{ width: '0%' }}
                animate={{ width: `${Math.max(2, r.share * 100)}%` }}
                transition={timing(600, { delay: i * 60 })}
                style={{ height: 8, borderRadius: 4, backgroundColor: i === 0 ? gradient.hero[0] : i === 1 ? gradient.hero[1] : palette.textSubtle }}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
