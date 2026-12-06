import type { BillingCycle } from '@/domain/cycles';
import { minorDigits } from '@/domain/money/currencies';
import { minorToDecimalString, parseAmountToMinor } from '@/domain/money/money';
import { subscriptionInputSchema, type Category, type Subscription, type SubscriptionInput, type SubscriptionStatus } from '@/domain/schemas';
import { colorForName, findTemplate, merchantKeyFor } from '@/domain/templates';
import type { IsoDate } from '@/lib/dates';

/** Raw, string-based form values (what the inputs hold). */
export interface FormValues {
  name: string;
  amount: string;
  currency: string;
  billingCycle: BillingCycle;
  customDays: string;
  startDate: IsoDate;
  status: SubscriptionStatus;
  trialEndDate: IsoDate | null;
  category: Category;
  paymentMethodLabel: string;
  planLabel: string;
  notes: string;
  color: string;
  colorTouched: boolean;
  isUnused: boolean;
  merchantKey: string | null;
}

export type FormErrors = Partial<Record<keyof FormValues, string>>;

export function initialValues(opts: {
  existing?: Subscription;
  templateKey?: string;
  name?: string;
  baseCurrency: string;
  today: IsoDate;
}): FormValues {
  const { existing, templateKey, baseCurrency, today } = opts;
  if (existing) {
    return {
      name: existing.name,
      amount: minorToDecimalString(existing.amountMinor, existing.currency),
      currency: existing.currency,
      billingCycle: existing.billingCycle,
      customDays: existing.customIntervalDays ? String(existing.customIntervalDays) : '',
      startDate: existing.startDate,
      status: existing.status,
      trialEndDate: existing.trialEndDate,
      category: existing.category,
      paymentMethodLabel: existing.paymentMethodLabel ?? '',
      planLabel: existing.planLabel ?? '',
      notes: existing.notes ?? '',
      color: existing.color,
      colorTouched: true,
      isUnused: existing.isUnused,
      merchantKey: existing.merchantKey,
    };
  }
  const tpl = templateKey ? findTemplate(templateKey) : undefined;
  const name = tpl?.name ?? opts.name ?? '';
  return {
    name,
    amount: '',
    currency: baseCurrency,
    billingCycle: tpl?.defaultCycle ?? 'monthly',
    customDays: '',
    startDate: today,
    status: 'active',
    trialEndDate: null,
    category: tpl?.category ?? 'other',
    paymentMethodLabel: '',
    planLabel: '',
    notes: '',
    color: tpl?.color ?? colorForName(name || 'Renewly'),
    colorTouched: !!tpl,
    isUnused: false,
    merchantKey: tpl ? tpl.key : null,
  };
}

const emptyToNull = (s: string) => (s.trim() ? s.trim() : null);

/** Validate raw values. Returns either a SubscriptionInput or field errors (i18n keys). */
export function validate(v: FormValues): { ok: true; input: SubscriptionInput } | { ok: false; errors: FormErrors } {
  const errors: FormErrors = {};
  const amountMinor = parseAmountToMinor(v.amount, v.currency);
  if (amountMinor === null) errors.amount = 'amount_invalid';
  const customDays = v.billingCycle === 'custom' ? Number.parseInt(v.customDays, 10) : null;
  if (v.billingCycle === 'custom' && (!customDays || customDays <= 0 || customDays > 3660)) {
    errors.customDays = 'interval_required';
  }
  const candidate: SubscriptionInput = {
    name: v.name.trim(),
    category: v.category,
    amountMinor: amountMinor ?? 0,
    currency: v.currency,
    billingCycle: v.billingCycle,
    customIntervalDays: v.billingCycle === 'custom' ? (customDays ?? null) : null,
    startDate: v.startDate,
    status: v.status,
    trialEndDate: v.status === 'trial' ? v.trialEndDate : null,
    paymentMethodLabel: emptyToNull(v.paymentMethodLabel),
    notes: emptyToNull(v.notes),
    color: v.color,
    isUnused: v.isUnused,
    merchantKey: v.merchantKey ?? (v.name.trim() ? merchantKeyFor(v.name) : null),
    planLabel: emptyToNull(v.planLabel),
  };
  const parsed = subscriptionInputSchema.safeParse(candidate);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      const map: Record<string, keyof FormValues> = {
        name: 'name',
        trialEndDate: 'trialEndDate',
        customIntervalDays: 'customDays',
        startDate: 'startDate',
        amountMinor: 'amount',
      };
      const key = typeof field === 'string' ? map[field] : undefined;
      if (key && !errors[key]) {
        errors[key] =
          key === 'name' ? 'name_required' : key === 'trialEndDate' ? 'trial_end_required' : key === 'customDays' ? 'interval_required' : key === 'amount' ? 'amount_invalid' : 'invalid_date';
      }
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, input: parsed.success ? parsed.data : candidate };
}

export function amountDigits(currency: string): number {
  return minorDigits(currency);
}
