import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { I18nManager } from 'react-native';
import type { LanguagePref } from '@/domain/schemas';
import type { UiLanguage } from '@/domain/money/format';
import en from './locales/en.json';
import ar from './locales/ar.json';
import hi from './locales/hi.json';

export const SUPPORTED_LANGUAGES: readonly UiLanguage[] = ['en', 'ar', 'hi'];

export function deviceLanguage(): UiLanguage {
  const code = getLocales()[0]?.languageCode ?? 'en';
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code) ? (code as UiLanguage) : 'en';
}

export function resolveLanguage(pref: LanguagePref): UiLanguage {
  return pref === 'system' ? deviceLanguage() : pref;
}

export function isRtlLanguage(lang: UiLanguage): boolean {
  return lang === 'ar';
}

let initialized = false;

export function initI18n(lang: UiLanguage): typeof i18n {
  if (!initialized) {
    // eslint-disable-next-line import/no-named-as-default-member -- instance API is intended
    void i18n.use(initReactI18next).init({
      resources: { en: { translation: en }, ar: { translation: ar }, hi: { translation: hi } },
      lng: lang,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
      returnNull: false,
      initAsync: false,
    });
    initialized = true;
  } else if (i18n.language !== lang) {
    // eslint-disable-next-line import/no-named-as-default-member -- instance API is intended
    void i18n.changeLanguage(lang);
  }
  return i18n;
}

/**
 * Align native layout direction with the language. Returns true when the
 * direction changed and the app must reload for it to take effect.
 */
export function applyLayoutDirection(lang: UiLanguage): boolean {
  const wantRTL = isRtlLanguage(lang);
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL !== wantRTL) {
    I18nManager.forceRTL(wantRTL);
    return true;
  }
  return false;
}

export default i18n;
