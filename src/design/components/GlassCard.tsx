import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { useTheme } from '../theme';
import { gradient, radius } from '../tokens';

/**
 * Hero card: a soft violet→teal glow behind frosted glass, with a thin
 * gradient border. Text sits on the glass (dark navy / white surface), never
 * directly on the gradient, so contrast stays ≥ 4.5:1.
 */
export function GlassCard({ children, style, ...rest }: ViewProps) {
  const { scheme } = useTheme();
  const dark = scheme === 'dark';
  return (
    <View style={[styles.wrap, style]} {...rest}>
      <LinearGradient
        colors={[...gradient.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.inner}>
        <LinearGradient
          colors={dark ? ['rgba(124,92,255,0.55)', 'rgba(45,212,191,0.35)'] : ['rgba(124,92,255,0.25)', 'rgba(45,212,191,0.2)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <BlurView
          intensity={dark ? 40 : 60}
          tint={dark ? 'systemThinMaterialDark' : 'systemThinMaterialLight'}
          blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: dark ? 'rgba(11,16,32,0.55)' : 'rgba(255,255,255,0.72)' },
          ]}
        />
        <View style={styles.content}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: radius.card + 1,
    padding: 1,
    overflow: 'hidden',
    shadowColor: '#7C5CFF',
    shadowOpacity: 0.35,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  inner: { borderRadius: radius.card, overflow: 'hidden' },
  content: { padding: 20 },
});
