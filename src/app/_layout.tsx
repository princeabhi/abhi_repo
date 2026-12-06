import '../../global.css';
import { useEffect, useMemo, useState } from 'react';
import { AppState, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack, SplashScreen } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { I18nextProvider } from 'react-i18next';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { ThemeProvider, useTheme } from '@/design/theme';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { applyLayoutDirection, initI18n, isRtlLanguage, resolveLanguage } from '@/i18n';
import { useAppStore } from '@/stores/useAppStore';

void SplashScreen.preventAutoHideAsync();

function ThemedStack() {
  const { palette, scheme } = useTheme();
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(palette.bg);
  }, [palette.bg]);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="subscription/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="subscription/edit" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="add" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

function InitError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: '#0B1020' }}>
      <Text variant="heading" align="center">
        {"Renewly couldn't open its local database."}
      </Text>
      <Text tone="muted" align="center" selectable>
        {message}
      </Text>
      <Button label="Try again" onPress={onRetry} />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
  });
  const ready = useAppStore((s) => s.ready);
  const initError = useAppStore((s) => s.initError);
  const init = useAppStore((s) => s.init);
  const tick = useAppStore((s) => s.tick);
  const settings = useAppStore((s) => s.settings);
  const [attempt, setAttempt] = useState(0);

  const lang = resolveLanguage(settings.language);
  const i18n = useMemo(() => initI18n(lang), [lang]);

  useEffect(() => {
    void init();
  }, [init, attempt]);

  useEffect(() => {
    if (ready) applyLayoutDirection(lang);
  }, [ready, lang]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void tick();
    });
    return () => sub.remove();
  }, [tick]);

  const fontsDone = fontsLoaded || !!fontError;
  useEffect(() => {
    if (fontsDone && (ready || initError)) void SplashScreen.hideAsync();
  }, [fontsDone, ready, initError]);

  if (!fontsDone || (!ready && !initError)) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nextProvider i18n={i18n}>
          <ThemeProvider pref={settings.theme} language={lang} isRTL={isRtlLanguage(lang)}>
            {initError ? <InitError message={initError} onRetry={() => setAttempt((a) => a + 1)} /> : <ThemedStack />}
          </ThemeProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
