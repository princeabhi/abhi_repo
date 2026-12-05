import { View } from 'react-native';
import { readableOn } from '../tokens';
import { Text } from './Text';

/** First letters of up to two words, script-agnostic ("OSN+" → "O", "YouTube Premium" → "YP"). */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0] ?? '');
  return letters.join('').toUpperCase() || '?';
}

/** Monogram avatar in a brand-ish colour. No trademarked logos are bundled. */
export function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        variant="label"
        weight="bold"
        style={{ color: readableOn(color), fontSize: size * 0.38, lineHeight: size * 0.46 }}
        maxFontSizeMultiplier={1.2}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
