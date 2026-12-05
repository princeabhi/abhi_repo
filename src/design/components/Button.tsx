import { ActivityIndicator, Pressable, View, type PressableProps } from 'react-native';
import { useTheme } from '../theme';
import { radius, TOUCH_TARGET } from '../tokens';
import { haptics } from '@/lib/haptics';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
  hapticStyle?: 'tap' | 'medium' | 'success' | 'none';
}

export function Button({
  label,
  variant = 'primary',
  icon,
  loading,
  fullWidth,
  size = 'md',
  disabled,
  hapticStyle = 'tap',
  onPress,
  ...rest
}: ButtonProps) {
  const { palette } = useTheme();
  const bg = {
    primary: palette.primary,
    secondary: palette.surface2,
    ghost: 'transparent',
    destructive: palette.surface2,
  }[variant];
  const fg = {
    primary: palette.onPrimary,
    secondary: palette.text,
    ghost: palette.primaryText,
    destructive: palette.dangerText,
  }[variant];
  const tone = variant === 'primary' ? 'onPrimary' : variant === 'ghost' ? 'primary' : variant === 'destructive' ? 'danger' : 'default';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={(e) => {
        if (hapticStyle !== 'none') haptics[hapticStyle]();
        onPress?.(e);
      }}
      style={({ pressed }) => ({
        minHeight: size === 'lg' ? 56 : TOUCH_TARGET + 4,
        paddingHorizontal: 20,
        borderRadius: radius.button,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: fullWidth ? 'stretch' : 'auto',
        opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
      {...rest}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={20} color={fg} /> : null}
        <Text variant="label" weight="semibold" tone={tone} style={{ fontSize: size === 'lg' ? 17 : 16 }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Square icon-only button with a 44pt hit area. */
export function IconButton({
  icon,
  label,
  onPress,
  tone = 'text',
  size = 22,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: 'text' | 'textMuted' | 'primaryText' | 'dangerText';
  size?: number;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => ({
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        borderRadius: TOUCH_TARGET / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? palette.surface2 : 'transparent',
      })}
    >
      <Icon name={icon} size={size} tone={tone} />
    </Pressable>
  );
}
