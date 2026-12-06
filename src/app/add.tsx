import { router } from 'expo-router';
import { MotiView } from 'moti';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/design/components/Avatar';
import { IconButton } from '@/design/components/Button';
import { PressableCard } from '@/design/components/Card';
import { Icon } from '@/design/components/Icon';
import { Text } from '@/design/components/Text';
import { timing } from '@/design/motion';
import { useTheme } from '@/design/theme';
import { radius } from '@/design/tokens';
import { TEMPLATES } from '@/domain/templates';
import { haptics } from '@/lib/haptics';

export default function AddScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { palette, font, isRTL } = useTheme();
  const [query, setQuery] = useState('');

  const templates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? TEMPLATES.filter((tpl) => tpl.name.toLowerCase().includes(q)) : TEMPLATES;
  }, [query]);

  const openForm = (template?: string) => {
    haptics.tap();
    router.replace({ pathname: '/subscription/edit', params: template ? { template } : { name: query.trim() } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: insets.top > 30 ? 12 : insets.top + 12 }}>
        <View style={{ width: 44 }} />
        <Text variant="heading" accessibilityRole="header">
          {t('add.title')}
        </Text>
        <IconButton icon="close" label={t('common.close')} onPress={() => router.back()} />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.surface, borderRadius: radius.button, paddingHorizontal: 12, minHeight: 48 }}
        >
          <Icon name="search" size={18} tone="textSubtle" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('add.search')}
            placeholderTextColor={palette.textSubtle}
            accessibilityLabel={t('add.search')}
            autoCorrect={false}
            style={{ flex: 1, color: palette.text, fontFamily: font('medium'), fontSize: 16, textAlign: isRTL ? 'right' : 'left' }}
          />
        </View>

        <PressableCard onPress={() => openForm()} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLabel={t('add.custom')}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: palette.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="create-outline" size={22} tone="primaryText" />
          </View>
          <View style={{ flex: 1 }}>
            <Text weight="semibold">{query.trim() ? `${t('add.custom')}: “${query.trim()}”` : t('add.custom')}</Text>
            <Text variant="caption" tone="muted">
              {t('add.customBody')}
            </Text>
          </View>
          <Icon name="chevron-forward" size={18} tone="textSubtle" />
        </PressableCard>

        <Text variant="label" tone="muted" weight="semibold" accessibilityRole="header" style={{ marginTop: 8 }}>
          {t('add.quickAdd')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 }}>
          {templates.map((tpl, i) => (
            <MotiView key={tpl.key} from={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={timing(250, { delay: i * 20 })} style={{ width: '33.333%', padding: 6 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${tpl.name}, ${t(`category.${tpl.category}`)}`}
                onPress={() => openForm(tpl.key)}
                style={({ pressed }) => ({
                  alignItems: 'center',
                  gap: 8,
                  paddingVertical: 14,
                  paddingHorizontal: 6,
                  borderRadius: radius.card,
                  backgroundColor: pressed ? palette.surface2 : palette.surface,
                  minHeight: 112,
                })}
              >
                <Avatar name={tpl.name} color={tpl.color} size={48} />
                <Text variant="caption" weight="semibold" align="center" numberOfLines={2}>
                  {tpl.name}
                </Text>
              </Pressable>
            </MotiView>
          ))}
        </View>
        {templates.length === 0 ? (
          <Text tone="muted" align="center">
            {t('empty.noResults')}
          </Text>
        ) : null}
        <Text variant="caption" tone="subtle" align="center">
          {t('add.priceNote')}
        </Text>
      </ScrollView>
    </View>
  );
}
