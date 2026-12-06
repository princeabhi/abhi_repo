import React, { forwardRef, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../theme';
import { radius } from '../tokens';
import { Text } from './Text';

export interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  hint?: string;
  trailing?: ReactNode;
}

export const Input = forwardRef<React.ComponentRef<typeof TextInput>, InputProps>(function Input(
  { label, error, hint, trailing, style, ...rest },
  ref,
) {
  const { palette, font, isRTL } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" tone="muted" nativeID={`label-${label}`}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 52,
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: error ? palette.danger : palette.border,
          backgroundColor: palette.surface,
          paddingHorizontal: 14,
        }}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityLabelledBy={`label-${label}`}
          placeholderTextColor={palette.textSubtle}
          style={[
            {
              flex: 1,
              color: palette.text,
              fontFamily: font('medium'),
              fontSize: 16,
              paddingVertical: 12,
              textAlign: isRTL ? 'right' : 'left',
            },
            style,
          ]}
          {...rest}
        />
        {trailing}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="subtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
});
