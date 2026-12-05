import { Pressable, View, type PressableProps, type ViewProps } from 'react-native';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { haptics } from '@/lib/haptics';

function useCardStyle(elevated: boolean) {
  const { scheme, palette } = useTheme();
  return [
    {
      backgroundColor: palette.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: scheme === 'dark' ? palette.border : 'transparent',
    },
    elevated
      ? scheme === 'dark'
        ? { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 4 }
        : { shadowColor: '#1B2559', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 3 }
      : null,
  ];
}

export interface CardProps extends ViewProps {
  elevated?: boolean;
  padded?: boolean;
}

export function Card({ elevated = true, padded = true, style, ...rest }: CardProps) {
  const base = useCardStyle(elevated);
  return <View style={[...base, padded ? { padding: 16 } : null, style]} {...rest} />;
}

export interface PressableCardProps extends Omit<PressableProps, 'style'> {
  elevated?: boolean;
  padded?: boolean;
  style?: ViewProps['style'];
}

export function PressableCard({ elevated = true, padded = true, style, onPress, ...rest }: PressableCardProps) {
  const base = useCardStyle(elevated);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={(e) => {
        haptics.tap();
        onPress?.(e);
      }}
      style={({ pressed }) => [...base, padded ? { padding: 16 } : null, { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }, style]}
      {...rest}
    />
  );
}
