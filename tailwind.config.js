/**
 * Colours are CSS variables set at runtime by src/design/theme.tsx from
 * src/design/tokens.ts (the single source of truth). Do not hard-code hex
 * values here.
 */
const v = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        surface: v('surface'),
        surface2: v('surface2'),
        border: v('border'),
        text: v('text'),
        muted: v('textMuted'),
        subtle: v('textSubtle'),
        primary: v('primary'),
        'primary-text': v('primaryText'),
        accent: v('accent'),
        'accent-text': v('accentText'),
        success: v('success'),
        warning: v('warning'),
        danger: v('danger'),
        'success-text': v('successText'),
        'warning-text': v('warningText'),
        'danger-text': v('dangerText'),
        'on-primary': v('onPrimary'),
      },
      borderRadius: {
        sm: '10px',
        button: '14px',
        card: '20px',
        xl: '28px',
      },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
    },
  },
  plugins: [],
};
