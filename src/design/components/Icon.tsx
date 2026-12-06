import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { useTheme } from '../theme';
import type { Palette } from '../tokens';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Icons that point "forward/back" and must mirror in RTL layouts. */
const DIRECTIONAL = new Set<string>([
  'chevron-forward',
  'chevron-back',
  'arrow-forward',
  'arrow-back',
  'chevron-forward-outline',
  'chevron-back-outline',
]);

export function Icon({
  name,
  size = 22,
  color,
  tone = 'text',
}: {
  name: IconName;
  size?: number;
  color?: string;
  tone?: keyof Palette;
}) {
  const { palette, isRTL } = useTheme();
  const flip = isRTL && DIRECTIONAL.has(name);
  return (
    <Ionicons
      name={name}
      size={size}
      color={color ?? palette[tone]}
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
