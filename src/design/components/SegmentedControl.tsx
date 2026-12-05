import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { haptics } from '@/lib/haptics';
import { Text } from './Text';

export interface Segment<T extends string> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  accessibilityLabel,
}: {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel?: string;
}) {
  const { palette } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', backgroundColor: palette.surface2, borderRadius: radius.button, padding: 4, gap: 4 }}
    >
      {segments.map((s) => {
        const selected = s.value === value;
        return (
          <Pressable
            key={s.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={s.label}
            onPress={() => {
              if (!selected) haptics.tap();
              onChange(s.value);
            }}
            style={{
              flex: 1,
              minHeight: 40,
              borderRadius: radius.button - 4,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: selected ? palette.surface : 'transparent',
              paddingHorizontal: 6,
            }}
          >
            <Text variant="caption" weight="semibold" tone={selected ? 'default' : 'muted'} numberOfLines={1}>
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
