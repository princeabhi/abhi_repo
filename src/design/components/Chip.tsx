import { Pressable, View } from 'react-native';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { haptics } from '@/lib/haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ChipTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export interface ChipProps {
  label: string;
  tone?: ChipTone;
  icon?: IconName;
  /** Makes the chip a toggle (filters, segmented options). */
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Chip({ label, tone = 'neutral', icon, selected, onPress, accessibilityLabel }: ChipProps) {
  const { palette, scheme } = useTheme();
  const alpha = scheme === 'dark' ? '26' : '1A'; // ~15% / 10% tint
  const map = {
    neutral: { bg: palette.surface2, fg: palette.textMuted, toneKey: 'muted' as const },
    primary: { bg: palette.primary + alpha, fg: palette.primaryText, toneKey: 'primary' as const },
    success: { bg: palette.success + alpha, fg: palette.successText, toneKey: 'success' as const },
    warning: { bg: palette.warning + alpha, fg: palette.warningText, toneKey: 'warning' as const },
    danger: { bg: palette.danger + alpha, fg: palette.dangerText, toneKey: 'danger' as const },
  }[tone];
  const isToggle = selected !== undefined;
  const bg = isToggle ? (selected ? palette.primary : palette.surface2) : map.bg;
  const textTone = isToggle ? (selected ? 'onPrimary' : 'muted') : map.toneKey;
  const fg = isToggle ? (selected ? palette.onPrimary : palette.textMuted) : map.fg;

  const content = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: onPress ? 14 : 10,
        paddingVertical: onPress ? 10 : 4,
        borderRadius: radius.pill,
        backgroundColor: bg,
      }}
    >
      {icon ? <Icon name={icon} size={14} color={fg} /> : null}
      <Text variant="caption" weight="semibold" tone={textTone}>
        {label}
      </Text>
    </View>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityLabel={accessibilityLabel ?? label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole={isToggle ? 'togglebutton' : 'button'}
      accessibilityState={isToggle ? { selected } : undefined}
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={{ top: 4, bottom: 4 }}
      style={{ minHeight: 44, justifyContent: 'center' }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
    >
      {content}
    </Pressable>
  );
}
