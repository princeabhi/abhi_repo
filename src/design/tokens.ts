/**
 * Design tokens — the single source of truth for colours, spacing, radius and
 * type. `tailwind.config.js` reads the palette from here (via CSS variables)
 * so NativeWind classes and JS-only consumers (gradients, charts, status bar)
 * always agree.
 */

export const brand = {
  violet: '#7C5CFF',
  teal: '#2DD4BF',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
} as const;

export const gradient = {
  hero: [brand.violet, brand.teal] as const,
} as const;

/** Icon/text colour on top of the violet→teal gradient (≥ 4.3:1 across the whole ramp). */
export const ON_GRADIENT = '#0B1020';

export interface Palette {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  /** Solid fill for primary buttons (white text ≥ 4.5:1). */
  primary: string;
  /** Primary-coloured text/links on bg/surfaces (≥ 4.5:1). */
  primaryText: string;
  accent: string;
  /** Accent-coloured text on bg/surfaces (≥ 4.5:1). */
  accentText: string;
  success: string;
  warning: string;
  danger: string;
  /** Foreground on primary (solid) surfaces. */
  onPrimary: string;
  /** Text colours for status chips (meet 4.5:1 on their tinted background). */
  successText: string;
  warningText: string;
  dangerText: string;
}

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    bg: '#0B1020',
    surface: '#121832',
    surface2: '#1A2142',
    border: '#262E52',
    text: '#F5F7FF',
    textMuted: '#A7AECB',
    textSubtle: '#8890B0',
    primary: '#6A48F5',
    primaryText: '#A996FF',
    accent: brand.teal,
    accentText: '#5EEAD4',
    success: brand.success,
    warning: brand.warning,
    danger: brand.danger,
    onPrimary: '#FFFFFF',
    successText: '#4ADE80',
    warningText: '#FBBF24',
    dangerText: '#F87171',
  },
  light: {
    bg: '#F7F8FC',
    surface: '#FFFFFF',
    surface2: '#EEF0F7',
    border: '#E2E5F0',
    text: '#0B1020',
    textMuted: '#4A5272',
    textSubtle: '#5F6787',
    primary: '#6A48F5',
    primaryText: '#5B3BE8',
    accent: '#0F9F8F',
    accentText: '#0F766E',
    success: '#15803D',
    warning: '#B45309',
    danger: '#DC2626',
    onPrimary: '#FFFFFF',
    successText: '#166534',
    warningText: '#92400E',
    dangerText: '#B91C1C',
  },
};

export const spacing = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;

export const radius = { sm: 10, button: 14, card: 20, xl: 28, pill: 999 } as const;

/** Minimum touch target (iOS HIG 44pt, Material 48dp → we use 44 and pad where needed). */
export const TOUCH_TARGET = 44;

export const fontFamily = {
  latin: {
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
    extrabold: 'Inter_800ExtraBold',
  },
  arabic: {
    regular: 'IBMPlexSansArabic_400Regular',
    medium: 'IBMPlexSansArabic_500Medium',
    semibold: 'IBMPlexSansArabic_600SemiBold',
    bold: 'IBMPlexSansArabic_700Bold',
    extrabold: 'IBMPlexSansArabic_700Bold',
  },
} as const;

export type FontWeightKey = keyof typeof fontFamily.latin;

export const typeScale = {
  display: { size: 40, lineHeight: 46, weight: 'extrabold' },
  title: { size: 28, lineHeight: 34, weight: 'bold' },
  heading: { size: 20, lineHeight: 26, weight: 'semibold' },
  body: { size: 16, lineHeight: 22, weight: 'regular' },
  label: { size: 14, lineHeight: 20, weight: 'medium' },
  caption: { size: 12, lineHeight: 16, weight: 'medium' },
} as const satisfies Record<string, { size: number; lineHeight: number; weight: FontWeightKey }>;

export type TypeVariant = keyof typeof typeScale;

/** "#RRGGBB" → "R G B" for CSS variables consumed as rgb(var(--x) / <alpha-value>). */
export function hexToRgbChannels(hex: string): string {
  const v = hex.replace('#', '');
  const n = parseInt(v, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** WCAG relative luminance contrast ratio. */
export function contrastRatio(fg: string, bg: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = hexToRgbChannels(hex).split(' ').map((c) => {
      const s = Number(c) / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [lum(fg), lum(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Pick black or white text for an arbitrary background (e.g. monogram colours). */
export function readableOn(bg: string): '#FFFFFF' | '#0B1020' {
  return contrastRatio('#FFFFFF', bg) >= contrastRatio('#0B1020', bg) ? '#FFFFFF' : '#0B1020';
}
