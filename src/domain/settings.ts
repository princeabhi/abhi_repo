import { baseCurrencyForRegion } from './money/currencies';
import { settingsSchema, type Settings } from './schemas';

export function defaultSettings(regionCode: string | null, deviceCurrency: string | null): Settings {
  return {
    baseCurrency: baseCurrencyForRegion(regionCode, deviceCurrency),
    theme: 'system',
    language: 'system',
    reminderOffsetsDays: [1, 3],
    remindersEnabled: true,
    appLockEnabled: false,
    onboarded: false,
  };
}

/** Merge stored key/values over defaults, dropping any invalid stored value. */
export function mergeSettings(defaults: Settings, stored: Record<string, unknown>): Settings {
  const merged: Settings = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Settings)[]) {
    if (!(key in stored)) continue;
    const candidate = { ...merged, [key]: stored[key] };
    if (settingsSchema.safeParse(candidate).success) Object.assign(merged, { [key]: stored[key] });
  }
  return merged;
}
