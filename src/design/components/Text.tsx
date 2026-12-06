import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme';
import { typeScale, type FontWeightKey, type Palette, type TypeVariant } from '../tokens';

export type TextTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'primary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'onPrimary'
  | 'onGradient';

const toneKey: Record<TextTone, keyof Palette | null> = {
  default: 'text',
  muted: 'textMuted',
  subtle: 'textSubtle',
  primary: 'primaryText',
  accent: 'accentText',
  success: 'successText',
  warning: 'warningText',
  danger: 'dangerText',
  onPrimary: 'onPrimary',
  onGradient: null,
};

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  tone?: TextTone;
  weight?: FontWeightKey;
  /** Use tabular (monospaced) digits — for amounts that animate or align. */
  tabular?: boolean;
  align?: 'auto' | 'left' | 'right' | 'center';
}

/** Themed text with the app's type scale. Respects dynamic type. */
export function Text({
  variant = 'body',
  tone = 'default',
  weight,
  tabular,
  align,
  style,
  maxFontSizeMultiplier,
  ...rest
}: TextProps) {
  const { palette, font } = useTheme();
  const t = typeScale[variant];
  const key = toneKey[tone];
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? (variant === 'display' ? 1.6 : 2)}
      style={[
        {
          fontFamily: font(weight ?? t.weight),
          fontSize: t.size,
          lineHeight: t.lineHeight,
          color: key ? palette[key] : '#0B1020',
          textAlign: align,
          writingDirection: 'auto',
        },
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
      {...rest}
    />
  );
}
