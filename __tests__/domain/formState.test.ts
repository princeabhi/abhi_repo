import { initialValues, validate } from '@/features/subscriptions/formState';

const base = () => initialValues({ templateKey: 'netflix', baseCurrency: 'SAR', today: '2026-12-05' });

describe('subscription form validation', () => {
  it('pre-fills identity from template but never the price', () => {
    const v = base();
    expect(v.name).toBe('Netflix');
    expect(v.category).toBe('video');
    expect(v.amount).toBe('');
    expect(v.currency).toBe('SAR');
  });

  it('requires an amount', () => {
    const r = validate(base());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.amount).toBe('amount_invalid');
  });

  it('accepts a valid KWD amount with 3 decimals and rejects 4', () => {
    const ok = validate({ ...base(), currency: 'KWD', amount: '2.500' });
    expect(ok.ok && ok.input.amountMinor).toBe(2500);
    const bad = validate({ ...base(), currency: 'KWD', amount: '2.5005' });
    expect(bad.ok).toBe(false);
  });

  it('validates trial end and custom interval', () => {
    const trial = validate({ ...base(), amount: '10', status: 'trial', trialEndDate: null });
    expect(!trial.ok && trial.errors.trialEndDate).toBe('trial_end_required');
    const custom = validate({ ...base(), amount: '10', billingCycle: 'custom', customDays: '' });
    expect(!custom.ok && custom.errors.customDays).toBe('interval_required');
    const customOk = validate({ ...base(), amount: '10', billingCycle: 'custom', customDays: '45' });
    expect(customOk.ok && customOk.input.customIntervalDays).toBe(45);
  });

  it('requires a name', () => {
    const r = validate({ ...base(), name: '  ', amount: '5' });
    expect(!r.ok && r.errors.name).toBe('name_required');
  });

  it('round-trips an existing subscription', () => {
    const r = validate({ ...base(), amount: '1,00,000', currency: 'INR' });
    expect(r.ok && r.input.amountMinor).toBe(10_000_000);
  });
});
