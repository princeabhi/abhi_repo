import { formatAmountNumber, formatMoney, formatMoneySpoken, groupDigits } from '@/domain/money/format';

const m = (amountMinor: number, currency: string) => ({ amountMinor, currency });

describe('groupDigits', () => {
  it('uses western grouping', () => {
    expect(groupDigits('1234567', false)).toBe('1,234,567');
    expect(groupDigits('123', false)).toBe('123');
    expect(groupDigits('1000', false)).toBe('1,000');
  });

  it('uses Indian lakh/crore grouping', () => {
    expect(groupDigits('100000', true)).toBe('1,00,000');
    expect(groupDigits('10000000', true)).toBe('1,00,00,000');
    expect(groupDigits('1234567', true)).toBe('12,34,567');
    expect(groupDigits('1000', true)).toBe('1,000');
  });
});

describe('formatMoney (English)', () => {
  it('formats INR with lakh grouping and ₹', () => {
    expect(formatMoney(m(10_000_000, 'INR'))).toBe('₹1,00,000.00');
    expect(formatMoney(m(1_234_567_89, 'INR'))).toBe('₹12,34,567.89');
  });

  it('formats SAR / AED with codes', () => {
    expect(formatMoney(m(4999, 'SAR'))).toBe('SAR 49.99');
    expect(formatMoney(m(123456, 'AED'))).toBe('AED 1,234.56');
  });

  it('formats 3-decimal currencies with 3 decimals', () => {
    expect(formatMoney(m(1250, 'KWD'))).toBe('KWD 1.250');
    expect(formatMoney(m(5, 'BHD'))).toBe('BHD 0.005');
    expect(formatMoney(m(1_234_567, 'OMR'))).toBe('OMR 1,234.567');
  });

  it('formats glyph symbols as prefix', () => {
    expect(formatMoney(m(1299, 'USD'))).toBe('$12.99');
    expect(formatMoney(m(999, 'EUR'))).toBe('€9.99');
    expect(formatMoney(m(-500, 'GBP'))).toBe('-£5.00');
  });

  it('falls back to ISO code', () => {
    expect(formatMoney(m(1500, 'JPY'))).toBe('¥1,500');
    expect(formatMoney(m(1500, 'CHF'))).toBe('CHF 15.00');
    expect(formatMoney(m(1299, 'USD'), { display: 'code' })).toBe('USD 12.99');
  });

  it('trims zero minor units on request', () => {
    expect(formatMoney(m(125000, 'SAR'), { trimZeroMinor: true })).toBe('SAR 1,250');
    expect(formatMoney(m(125050, 'SAR'), { trimZeroMinor: true })).toBe('SAR 1,250.50');
  });
});

describe('formatMoney (Arabic)', () => {
  it('uses Arabic symbols after the amount', () => {
    expect(formatMoney(m(4999, 'SAR'), { lang: 'ar' })).toBe('49.99 ر.س');
    expect(formatMoney(m(3675, 'AED'), { lang: 'ar' })).toBe('36.75 د.إ');
    expect(formatMoney(m(1250, 'KWD'), { lang: 'ar' })).toBe('1.250 د.ك');
    expect(formatMoney(m(10_000_000, 'INR'), { lang: 'ar' })).toBe('1,00,000.00 ₹');
  });
});

describe('formatAmountNumber / spoken', () => {
  it('formats number only', () => {
    expect(formatAmountNumber(m(10_000_000, 'INR'))).toBe('1,00,000.00');
  });
  it('gives a screen-reader label', () => {
    expect(formatMoneySpoken(m(4999, 'SAR'))).toBe('49.99 Saudi Riyal');
    expect(formatMoneySpoken(m(4999, 'SAR'), 'ar')).toBe('49.99 ريال سعودي');
  });
});
