import { MotiView } from 'moti';
import type { DimensionValue } from 'react-native';
import { timing } from '../motion';
import { useTheme } from '../theme';

/** Pulsing placeholder block for loading states. */
export function Skeleton({ width = '100%', height = 16, radius = 8 }: { width?: DimensionValue; height?: number; radius?: number }) {
  const { palette } = useTheme();
  return (
    <MotiView
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      from={{ opacity: 0.45 }}
      animate={{ opacity: 1 }}
      transition={timing(800, { loop: true })}
      style={{ width, height, borderRadius: radius, backgroundColor: palette.surface2 }}
    />
  );
}
