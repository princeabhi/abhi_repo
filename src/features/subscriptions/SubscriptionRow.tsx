import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/design/components/Amount';
import { Avatar } from '@/design/components/Avatar';
import { Chip } from '@/design/components/Chip';
import { Icon } from '@/design/components/Icon';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import type { Subscription } from '@/domain/schemas';
import { formatMoney } from '@/domain/money/format';
import { diffDays } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { useLanguage } from '@/i18n/useLanguage';
import { cycleLabel, daysTone, perCycleSuffix, relativeDays } from './labels';

export interface SubscriptionRowProps {
  sub: Subscription;
  today: string;
  onPress: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
}

export function SubscriptionRow({ sub, today, onPress, onEdit, onCancel }: SubscriptionRowProps) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { palette } = useTheme();
  const swipeRef = useRef<SwipeableMethods>(null);

  const dueDate = sub.status === 'trial' && sub.trialEndDate ? sub.trialEndDate : sub.nextRenewalDate;
  const days = diffDays(today, dueDate);
  const inactive = sub.status === 'cancelled' || sub.status === 'paused';
  const when = inactive ? t(`status.${sub.status}`) : relativeDays(t, days);
  const money = { amountMinor: sub.amountMinor, currency: sub.currency };
  const subtitle = [cycleLabel(t, sub.billingCycle, sub.customIntervalDays), sub.status === 'trial' ? t('status.trial') : null]
    .filter(Boolean)
    .join(' · ');

  const a11y = t('subs.a11yItem', {
    name: sub.name,
    amount: formatMoney(money, { lang }),
    cycle: cycleLabel(t, sub.billingCycle, sub.customIntervalDays),
    when,
  });

  const action = (label: string, icon: 'create-outline' | 'close-circle-outline', bg: string, fn?: () => void) =>
    fn ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => {
          haptics.medium();
          swipeRef.current?.close();
          fn();
        }}
        style={{ width: 84, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, gap: 4 }}
      >
        <Icon name={icon} size={22} color="#FFFFFF" />
        <Text variant="caption" weight="semibold" style={{ color: '#FFFFFF' }}>
          {label}
        </Text>
      </Pressable>
    ) : null;

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={() => (
        <View style={{ flexDirection: 'row' }}>
          {action(t('subs.swipeEdit'), 'create-outline', '#4F46E5', onEdit)}
          {!inactive ? action(t('subs.swipeCancel'), 'close-circle-outline', '#B91C1C', onCancel) : null}
        </View>
      )}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityActions={[
          ...(onEdit ? [{ name: 'edit', label: t('subs.swipeEdit') }] : []),
          ...(onCancel && !inactive ? [{ name: 'cancel', label: t('subs.swipeCancel') }] : []),
        ]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'edit') onEdit?.();
          if (e.nativeEvent.actionName === 'cancel') onCancel?.();
        }}
        onPress={() => {
          haptics.tap();
          onPress();
        }}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          minHeight: 72,
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: pressed ? palette.surface2 : palette.surface,
          opacity: inactive ? 0.6 : 1,
        })}
      >
        <Avatar name={sub.name} color={sub.color} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="body" weight="semibold" numberOfLines={1}>
            {sub.name}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Amount value={money} variant="body" weight="bold" />
            <Text variant="caption" tone="subtle">
              {perCycleSuffix(t, sub.billingCycle, sub.customIntervalDays)}
            </Text>
          </View>
          <Chip label={when} tone={inactive ? 'neutral' : sub.status === 'trial' && days <= 3 ? 'warning' : daysTone(days)} />
        </View>
      </Pressable>
    </ReanimatedSwipeable>
  );
}
