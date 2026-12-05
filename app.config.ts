import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * APP_VARIANT selects the build flavour (set per EAS profile in eas.json):
 *   development | preview | production | sms
 * The `sms` variant is the only one that will ever request READ_SMS
 * (added in Phase 4 via a config plugin); all others never declare it.
 */
const variant = process.env.APP_VARIANT ?? 'development';
const isSmsVariant = variant === 'sms';

// Override with your own identifiers before the first EAS build.
const BUNDLE_ID = process.env.RENEWLY_BUNDLE_ID ?? 'app.renewly.mobile';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variant === 'production' ? 'Renewly' : `Renewly (${variant})`,
  slug: 'renewly',
  platforms: ['ios', 'android'],
  scheme: 'renewly',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: variant === 'production' ? BUNDLE_ID : `${BUNDLE_ID}.${variant}`,
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: variant === 'production' ? BUNDLE_ID : `${BUNDLE_ID}.${variant}`,
    adaptiveIcon: {
      backgroundColor: '#0B1020',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Privacy: keep the local database out of Android cloud backups.
    allowBackup: false,
    // Local-first: we never need these.
    blockedPermissions: [
      'android.permission.READ_CONTACTS',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      ...(isSmsVariant ? [] : ['android.permission.READ_SMS', 'android.permission.RECEIVE_SMS']),
    ],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-font',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#F7F8FC',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0B1020' },
      },
    ],
    ['expo-localization', { supportsRTL: true }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    appVariant: variant,
    featureSms: isSmsVariant,
    supportsRTL: true,
  },
});
