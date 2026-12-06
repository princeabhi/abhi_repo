import { z } from 'zod';
import { isIsoDate } from '@/lib/dates';
import { BILLING_CYCLES } from './cycles';
import { isCurrencyCode } from './money/currencies';

export const CATEGORIES = [
  'video',
  'music',
  'cloud',
  'productivity',
  'design',
  'ai',
  'shopping',
  'news',
  'gaming',
  'fitness',
  'education',
  'telecom',
  'finance',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const STATUSES = ['active', 'trial', 'paused', 'cancelled'] as const;
export type SubscriptionStatus = (typeof STATUSES)[number];

export const SOURCES = ['gmail', 'sms', 'manual'] as const;
export type SubscriptionSource = (typeof SOURCES)[number];

export const isoDate = z.string().refine(isIsoDate, { message: 'invalid_date' });
export const currencyCode = z.string().refine(isCurrencyCode, { message: 'invalid_currency' });
export const minorAmount = z.number().int().refine(Number.isSafeInteger, { message: 'invalid_amount' });
export const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const subscriptionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().trim().min(1).max(80),
    category: z.enum(CATEGORIES),
    amountMinor: minorAmount.nonnegative(),
    currency: currencyCode,
    billingCycle: z.enum(BILLING_CYCLES),
    customIntervalDays: z.number().int().positive().max(3660).nullable(),
    startDate: isoDate,
    nextRenewalDate: isoDate,
    status: z.enum(STATUSES),
    trialEndDate: isoDate.nullable(),
    paymentMethodLabel: z.string().trim().max(60).nullable(),
    source: z.enum(SOURCES),
    confidence: z.number().min(0).max(1),
    notes: z.string().max(1000).nullable(),
    color: hexColor,
    isUnused: z.boolean(),
    merchantKey: z.string().nullable(),
    planLabel: z.string().max(40).nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .superRefine((s, ctx) => {
    if (s.billingCycle === 'custom' && !s.customIntervalDays) {
      ctx.addIssue({ code: 'custom', path: ['customIntervalDays'], message: 'required' });
    }
    if (s.status === 'trial' && !s.trialEndDate) {
      ctx.addIssue({ code: 'custom', path: ['trialEndDate'], message: 'required' });
    }
  });
export type Subscription = z.infer<typeof subscriptionSchema>;

export const chargeSchema = z.object({
  id: z.string().min(1),
  subscriptionId: z.string().min(1),
  amountMinor: minorAmount,
  currency: currencyCode,
  date: isoDate,
  taxAmountMinor: minorAmount.nullable(),
  kind: z.enum(['charge', 'refund']),
  sourceRef: z.string().nullable(),
});
export type Charge = z.infer<typeof chargeSchema>;

/** Input accepted by the add/edit form (before ids/timestamps are assigned). */
export const subscriptionInputSchema = z
  .object({
    name: z.string().trim().min(1, 'name_required').max(80),
    category: z.enum(CATEGORIES),
    amountMinor: minorAmount.nonnegative(),
    currency: currencyCode,
    billingCycle: z.enum(BILLING_CYCLES),
    customIntervalDays: z.number().int().positive().max(3660).nullable(),
    startDate: isoDate,
    status: z.enum(STATUSES),
    trialEndDate: isoDate.nullable(),
    paymentMethodLabel: z.string().trim().max(60).nullable(),
    notes: z.string().max(1000).nullable(),
    color: hexColor,
    isUnused: z.boolean(),
    merchantKey: z.string().nullable(),
    planLabel: z.string().max(40).nullable(),
  })
  .superRefine((s, ctx) => {
    if (s.billingCycle === 'custom' && !s.customIntervalDays) {
      ctx.addIssue({ code: 'custom', path: ['customIntervalDays'], message: 'interval_required' });
    }
    if (s.status === 'trial' && !s.trialEndDate) {
      ctx.addIssue({ code: 'custom', path: ['trialEndDate'], message: 'trial_end_required' });
    }
  });
export type SubscriptionInput = z.infer<typeof subscriptionInputSchema>;

export const THEME_PREFS = ['system', 'dark', 'light'] as const;
export type ThemePref = (typeof THEME_PREFS)[number];

export const LANGUAGE_PREFS = ['system', 'en', 'ar', 'hi'] as const;
export type LanguagePref = (typeof LANGUAGE_PREFS)[number];

export const settingsSchema = z.object({
  baseCurrency: currencyCode,
  theme: z.enum(THEME_PREFS),
  language: z.enum(LANGUAGE_PREFS),
  reminderOffsetsDays: z.array(z.number().int().min(0).max(30)).max(5),
  remindersEnabled: z.boolean(),
  appLockEnabled: z.boolean(),
  onboarded: z.boolean(),
});
export type Settings = z.infer<typeof settingsSchema>;
