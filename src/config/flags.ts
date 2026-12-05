import Constants from 'expo-constants';
import { Platform } from 'react-native';

const extra = (Constants.expoConfig?.extra ?? {}) as { featureSms?: boolean; appVariant?: string };

/** Android SMS import — only in the `sms` EAS build profile, never on iOS. Off by default. */
export const FEATURE_SMS = Platform.OS === 'android' && extra.featureSms === true;

export const APP_VARIANT = extra.appVariant ?? 'development';
