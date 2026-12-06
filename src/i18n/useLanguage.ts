import { useTranslation } from 'react-i18next';
import type { UiLanguage } from '@/domain/money/format';

export function useLanguage(): UiLanguage {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  return lang === 'ar' || lang === 'hi' ? lang : 'en';
}
