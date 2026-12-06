import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useColorScheme as useSystemScheme, View } from 'react-native';
import { colorScheme as nwColorScheme, vars } from 'nativewind';
import type { ThemePref } from '@/domain/schemas';
import { fontFamily, hexToRgbChannels, palettes, type FontWeightKey, type Palette } from './tokens';

export interface Theme {
  scheme: 'dark' | 'light';
  palette: Palette;
  isRTL: boolean;
  /** Resolve a font family for the current script. */
  font: (weight: FontWeightKey) => string;
}

const ThemeContext = createContext<Theme | null>(null);

function cssVars(p: Palette) {
  const entries = Object.entries(p).map(([k, hex]) => [`--color-${k}`, hexToRgbChannels(hex)]);
  return vars(Object.fromEntries(entries));
}

export function ThemeProvider({
  pref,
  language,
  isRTL,
  children,
}: {
  pref: ThemePref;
  language: 'en' | 'ar' | 'hi';
  isRTL: boolean;
  children: ReactNode;
}) {
  const system = useSystemScheme();
  // Dark mode first: when the system has no preference we default to dark.
  const scheme: 'dark' | 'light' = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;

  useEffect(() => {
    nwColorScheme.set(scheme);
  }, [scheme]);

  const value = useMemo<Theme>(() => {
    const fonts = language === 'ar' ? fontFamily.arabic : fontFamily.latin;
    return { scheme, palette: palettes[scheme], isRTL, font: (w) => fonts[w] };
  }, [scheme, language, isRTL]);

  const style = useMemo(() => [{ flex: 1 }, cssVars(palettes[scheme])], [scheme]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={style}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside ThemeProvider');
  return t;
}
