import { create } from 'zustand';
import { getLocales } from 'expo-localization';
import { getDb } from '@/db/client';
import * as subsRepo from '@/db/repos/subscriptions';
import { getAllSettings, setSetting } from '@/db/repos/settings';
import { loadRates, type StoredRates } from '@/db/repos/fxRates';
import { refreshRatesIfStale } from '@/services/fx/fxService';
import { defaultSettings, mergeSettings } from '@/domain/settings';
import { buildSubscription, rollForward } from '@/domain/subscriptions';
import type { Settings, Subscription, SubscriptionInput, SubscriptionStatus } from '@/domain/schemas';
import { todayLocal } from '@/lib/dates';
import { newId } from '@/lib/ids';

export type FxStatus = 'idle' | 'loading' | 'ok' | 'offline';

interface AppState {
  ready: boolean;
  initError: string | null;
  subscriptions: Subscription[];
  invalidIds: string[];
  settings: Settings;
  rates: StoredRates | null;
  fxStatus: FxStatus;
  today: string;

  init: () => Promise<void>;
  reload: () => Promise<void>;
  saveSubscription: (input: SubscriptionInput, existingId?: string) => Promise<Subscription>;
  setStatus: (id: string, status: SubscriptionStatus) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  refreshRates: (force?: boolean) => Promise<FxStatus>;
  /** Re-evaluate "today" (e.g. on app foreground) and roll renewals forward. */
  tick: () => Promise<void>;
}

function deviceDefaults(): Settings {
  const locale = getLocales()[0];
  return defaultSettings(locale?.regionCode ?? null, locale?.currencyCode ?? null);
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  initError: null,
  subscriptions: [],
  invalidIds: [],
  settings: deviceDefaults(),
  rates: null,
  fxStatus: 'idle',
  today: todayLocal(),

  init: async () => {
    try {
      const db = await getDb();
      const stored = await getAllSettings(db);
      const settings = mergeSettings(deviceDefaults(), stored);
      // Persist the derived default base currency on first launch so it stays stable.
      if (!('baseCurrency' in stored)) await setSetting(db, 'baseCurrency', settings.baseCurrency);
      const rates = await loadRates(db);
      set({ settings, rates });
      await get().reload();
      set({ ready: true, initError: null });
      void get().refreshRates();
    } catch (e) {
      set({ initError: String(e), ready: false });
    }
  },

  reload: async () => {
    const db = await getDb();
    const today = todayLocal();
    const nowIso = new Date().toISOString();
    const { subscriptions, invalidIds } = await subsRepo.listSubscriptions(db);
    const rolled = subscriptions.map((s) => rollForward(s, today, nowIso));
    const changed = rolled.filter((s, i) => s !== subscriptions[i]);
    await subsRepo.upsertMany(db, changed);
    set({ subscriptions: rolled, invalidIds, today });
  },

  saveSubscription: async (input, existingId) => {
    const db = await getDb();
    const existing = existingId ? get().subscriptions.find((s) => s.id === existingId) : undefined;
    const sub = buildSubscription(input, {
      id: newId(),
      nowIso: new Date().toISOString(),
      today: todayLocal(),
      existing,
    });
    await subsRepo.upsertSubscription(db, sub);
    await get().reload();
    return sub;
  },

  setStatus: async (id, status) => {
    const db = await getDb();
    const sub = get().subscriptions.find((s) => s.id === id);
    if (!sub) return;
    // A trial needs an end date; without one the subscription becomes active instead.
    const effective: SubscriptionStatus = status === 'trial' && !sub.trialEndDate ? 'active' : status;
    const updated: Subscription = { ...sub, status: effective, updatedAt: new Date().toISOString() };
    await subsRepo.upsertSubscription(db, updated);
    await get().reload();
  },

  deleteSubscription: async (id) => {
    const db = await getDb();
    await subsRepo.deleteSubscription(db, id);
    await get().reload();
  },

  updateSettings: async (patch) => {
    const db = await getDb();
    const next = mergeSettings(get().settings, patch as Record<string, unknown>);
    for (const key of Object.keys(patch) as (keyof Settings)[]) {
      await setSetting(db, key, next[key]);
    }
    set({ settings: next });
  },

  refreshRates: async (force = false) => {
    set({ fxStatus: 'loading' });
    const db = await getDb();
    const result = await refreshRatesIfStale(db, { force });
    const status: FxStatus = result.status === 'failed' ? 'offline' : 'ok';
    set({ rates: result.stored, fxStatus: status });
    return status;
  },

  tick: async () => {
    if (!get().ready) return;
    if (get().today !== todayLocal()) await get().reload();
    void get().refreshRates();
  },
}));
