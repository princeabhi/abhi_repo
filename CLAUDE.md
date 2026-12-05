# Renewly — project guide for Claude

Local-first iOS/Android app that discovers, tracks and analyses subscription spending
(KSA, UAE, wider GCC, India). Approved plan: see "Architecture" below; phases at the end.

## Hard rules
- **Never read App Store / Play Store subscriptions** (impossible for third-party apps) and never mock it.
  Discovery = Gmail import (P3), Android SMS import behind a flag (P4), manual add.
- **No placeholder/fake data in the real app flow.** Templates pre-fill identity only, never prices.
  Missing FX rate ⇒ exclude and tell the user; never guess.
- **Money = integer minor units + ISO 4217 code.** No float math on amounts. FX uses BigInt scaled rates
  (`rate × 10^12`, quote per 1 USD); rounding is half-even, once, at display time (`Ratio` → `roundHalfEven`).
- Store original amount + currency; convert only for display.
- No data leaves the device except Gmail API (P3) and FX rate calls. No analytics, no ads.
- **Ask the user before adding any dependency** not in the approved list (see plan / package.json).
- Don't create or edit `ios/` or `android/` by hand (CNG). Native config goes in `app.config.ts` / config plugins.
- Use an EAS **development build** (Google Sign-In, SMS need native modules). Not Expo Go.

## Stack (Expo SDK 58 · RN 0.88 · React 19.3 · TypeScript 6 strict)
Expo Router (`src/app`), NativeWind 4 (+ Tailwind **3.4**, NativeWind 4 does not support Tailwind 4),
Reanimated 4 + Worklets + Moti, Zustand, Zod 4, expo-sqlite, expo-secure-store, i18next/react-i18next +
expo-localization, @expo/vector-icons (Ionicons), expo-blur/linear-gradient/haptics. Later phases:
victory-native + Skia (P2), expo-notifications (P2), google-signin (P3), expo-local-authentication,
expo-file-system/sharing (P5).

### SDK 58 gotchas found so far
- `npx expo install` can't reach api.expo.dev from the cloud sandbox: pin versions from
  `node_modules/expo/bundledNativeModules.json` and install with npm.
- Tabs: `import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs'` (the `expo-router` export is
  deprecated). Custom tab bars get `{ state, descriptors, emitter, navigateToTab }`, not `navigation`.
- TS 6 defaults `types` to `[]` → `tsconfig.json` sets `"types": ["jest"]`; `nativewind-env.d.ts` references
  `expo/types` (for `*.css`) and `nativewind/types`.
- Moti 0.30 typings reject valid `transition` objects under Reanimated 4 / TS 6 (runtime is fine). Always build
  transitions with `timing()` / `spring()` from `src/design/motion.ts`.
- RNTL 14: `render()` is async → `await render(...)`.
- Import Google Fonts by weight subpath (`@expo-google-fonts/inter/400Regular`), not the package index
  (which bundles every weight).

## Commands
```bash
npm install
npm run typecheck        # tsc --noEmit
npm run lint             # eslint .
npm test                 # jest (jest-expo preset)
npx expo export --platform ios --platform android --output-dir /tmp/export   # Metro/Hermes bundle check
CI=1 npx expo prebuild --no-install --clean   # config-plugin check; then: rm -rf ios android
# On your machine / EAS:
npx eas-cli@latest build --profile development --platform ios|android
npx expo start --dev-client
```
EAS profiles (`eas.json`): `development`, `development-simulator`, `preview`, `production`, `sms`
(Android-only; the only variant allowed to declare READ_SMS: `APP_VARIANT=sms`). Bundle id defaults to
`app.renewly.mobile[.variant]`; override with `RENEWLY_BUNDLE_ID`.

## Architecture
```
src/app/            Expo Router routes only (thin): (tabs)/{index,subscriptions,insights,settings},
                    add (modal), subscription/[id], subscription/edit (modal)
src/design/         tokens.ts (single source of truth), theme.tsx (CSS vars via nativewind `vars()`),
                    motion.ts, components/ (Text, Icon, Card, GlassCard, Button, Chip, Amount, Avatar,
                    ListItem, EmptyState, Skeleton, Screen, Input, SegmentedControl, DateField, CurrencyPicker)
src/domain/         Pure TS, no RN imports, fully unit-tested:
                    money/{currencies,money,format,fx}.ts, cycles.ts, insights.ts, schemas.ts (Zod),
                    subscriptions.ts, settings.ts, templates.ts
src/db/             client.ts (open + PRAGMA user_version migrations), migrations.ts, mappers.ts,
                    repos/{subscriptions,charges,settings,fxRates}.ts
src/services/fx/    providers.ts (open.er-api primary, Frankfurter fallback, Zod-validated), fxService.ts
src/stores/         useAppStore.ts (Zustand; DB is source of truth, store is the in-memory view)
src/features/       Screen-level pieces (home, subscriptions, insights, navigation)
src/i18n/           en (complete), ar (complete draft), hi (scaffold; falls back to en)
src/config/flags.ts FEATURE_SMS (Android + sms variant only)
__tests__/          domain/ + components/
```
Layering: `app → stores/features → db repos + services → domain`. `domain/` never imports React Native.

### Conventions
- Colours: only via tokens (`useTheme().palette` or NativeWind semantic classes like `bg-surface`,
  `text-muted`). Text on the violet→teal gradient uses `ON_GRADIENT` (navy). Primary *text* uses
  `primaryText`, never `primary` (contrast). Token contrast is unit-tested (≥ 4.5:1).
- RTL: use `start`/`end`/`marginStart` (never left/right); directional icons auto-flip in `<Icon>`.
  Language change that flips direction requires `reloadAppAsync()`.
- Accessibility: every pressable has a role + label; ≥ 44pt targets; `Amount` provides a spoken label.
- Dates: ISO `YYYY-MM-DD` strings in local calendar terms; arithmetic via `src/lib/dates.ts` (epoch days).
- Renewal dates are anchored to `startDate` (month-end safe); `rollForward` advances stale ones on load.
- Haptics through `src/lib/haptics.ts` only.

## Progress log
### Phase 1: design system, data model, manual add, dashboard, multi-currency (code complete, waiting on device confirmation)
- Scaffolded Expo SDK 58 app, EAS profiles, lint/test tooling.
- Design tokens + 15 components, dark-first theme with system/light/dark override, Inter + IBM Plex Sans Arabic.
- SQLite schema v1 (subscriptions, charges, detections, fx_rates, scan_log, settings, reminders).
- Full ISO 4217 table (first-class SAR/AED/INR/QAR/KWD/BHD/OMR/USD/EUR/GBP), Arabic symbols, lakh/crore,
  3-decimal currencies, BigInt FX, open.er-api + Frankfurter with daily cache and "rates as of".
- Screens: Home (glass hero with count-up, next renewal, bento stats, 30-day upcoming), Subscriptions
  (filters, swipe to edit or cancel), Add (14 quick-add templates + custom), Add/Edit form, Detail, Insights
  (category + currency breakdown; charts come in P2), Settings (base currency, theme, language, FX).
- Verified in the cloud sandbox: tsc clean, eslint clean, 76 Jest tests green, iOS + Android Hermes bundles
  export, prebuild applies plugins (manifest has no SMS/location/contacts permissions, allowBackup=false).
- **Still needed:** you install EAS dev builds on iOS and Android and confirm on device.

### Next phases
2. Reminders (expo-notifications, 1 and 3 days before renewal/trial end), insights charts (victory-native),
   12-month trend, smart flags.
3. Gmail import and review (google-signin, gmail.readonly, parsers + fixtures EN/AR).
4. Android SMS import (local Expo module, `sms` profile config plugin, bank parsers).
5. App lock, CSV export, delete all data, privacy screen, icon/splash, polish. Also consider excluding the
   SQLite file from iCloud backup on iOS.
