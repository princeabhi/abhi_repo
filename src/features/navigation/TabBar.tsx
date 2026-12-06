import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/design/components/Icon';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { gradient, ON_GRADIENT } from '@/design/tokens';
import { haptics } from '@/lib/haptics';

const ICONS: Record<string, { on: IconName; off: IconName; label: string }> = {
  index: { on: 'home', off: 'home-outline', label: 'tabs.home' },
  subscriptions: { on: 'albums', off: 'albums-outline', label: 'tabs.subscriptions' },
  insights: { on: 'pie-chart', off: 'pie-chart-outline', label: 'tabs.insights' },
  settings: { on: 'settings', off: 'settings-outline', label: 'tabs.settings' },
};

export const FAB_SIZE = 60;

/** Bottom tabs with a centred floating "+" (gradient) button. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { t } = useTranslation();
  const { palette, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  const renderTab = (index: number) => {
    const route = state.routes[index];
    if (!route) return null;
    const meta = ICONS[route.name];
    if (!meta) return null;
    const focused = state.index === index;
    return (
      <Pressable
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={t(meta.label)}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            haptics.tap();
            navigateToTab(route.key);
          }
        }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 52, gap: 2 }}
      >
        <Icon name={focused ? meta.on : meta.off} size={24} tone={focused ? 'primaryText' : 'textSubtle'} />
        <Text variant="caption" tone={focused ? 'primary' : 'subtle'} weight={focused ? 'semibold' : 'medium'} maxFontSizeMultiplier={1.3} numberOfLines={1}>
          {t(meta.label)}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        position: 'absolute',
        start: 0,
        end: 0,
        bottom: 0,
        paddingBottom: Math.max(insets.bottom, 8),
        paddingTop: 8,
        backgroundColor: palette.surface,
        borderTopWidth: 1,
        borderTopColor: palette.border,
        flexDirection: 'row',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: scheme === 'dark' ? 0.4 : 0.06,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: -4 },
        elevation: 12,
      }}
    >
      {renderTab(0)}
      {renderTab(1)}
      <View style={{ width: FAB_SIZE + 16, alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('tabs.add')}
          onPress={() => {
            haptics.medium();
            router.push('/add');
          }}
          style={({ pressed }) => ({
            marginTop: -FAB_SIZE / 2 - 4,
            transform: [{ scale: pressed ? 0.94 : 1 }],
            shadowColor: '#7C5CFF',
            shadowOpacity: 0.45,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 8 },
            elevation: 10,
          })}
        >
          <LinearGradient
            colors={[...gradient.hero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: FAB_SIZE,
              height: FAB_SIZE,
              borderRadius: FAB_SIZE / 2,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 4,
              borderColor: palette.bg,
            }}
          >
            <Icon name="add" size={30} color={ON_GRADIENT} />
          </LinearGradient>
        </Pressable>
      </View>
      {renderTab(2)}
      {renderTab(3)}
    </View>
  );
}
