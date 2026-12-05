import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { View } from 'react-native';
import { timing } from '../motion';
import { gradient, ON_GRADIENT } from '../tokens';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  footnote?: string;
}

export function EmptyState({ icon, title, body, actionLabel, onAction, footnote }: EmptyStateProps) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 12 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={timing(400)}
      style={{ alignItems: 'center', paddingHorizontal: 24, paddingVertical: 32, gap: 12 }}
    >
      <LinearGradient
        colors={[...gradient.hero]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}
      >
        <Icon name={icon} size={32} color={ON_GRADIENT} />
      </LinearGradient>
      <Text variant="heading" align="center" accessibilityRole="header">
        {title}
      </Text>
      {body ? (
        <Text variant="body" tone="muted" align="center">
          {body}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: 8 }}>
          <Button label={actionLabel} icon="add" onPress={onAction} />
        </View>
      ) : null}
      {footnote ? (
        <Text variant="caption" tone="subtle" align="center" style={{ marginTop: 12 }}>
          {footnote}
        </Text>
      ) : null}
    </MotiView>
  );
}
