import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Text } from './Text';

export interface ScreenProps {
  title?: string;
  subtitle?: string;
  headerRight?: ReactNode;
  scroll?: boolean;
  children: ReactNode;
  /** Extra bottom padding so content clears the tab bar + FAB. */
  bottomInset?: number;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
  refreshControl?: ScrollViewProps['refreshControl'];
}

export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
      <View style={{ flex: 1 }}>
        {subtitle ? (
          <Text variant="label" tone="muted">
            {subtitle}
          </Text>
        ) : null}
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function Screen({
  title,
  subtitle,
  headerRight,
  scroll = true,
  children,
  bottomInset = 120,
  contentContainerStyle,
  refreshControl,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { palette } = useTheme();
  const header = title ? <ScreenHeader title={title} subtitle={subtitle} right={headerRight} /> : null;
  const padding = { paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + bottomInset };

  if (!scroll) {
    return (
      <View style={[{ flex: 1, backgroundColor: palette.bg }, padding]}>
        {header}
        {children}
      </View>
    );
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.bg }}
      contentContainerStyle={[padding, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {header}
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 10 }}>
      <Text variant="label" tone="muted" weight="semibold" accessibilityRole="header">
        {children}
      </Text>
      {right}
    </View>
  );
}
