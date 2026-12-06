import {
  CURRENCIES,
  FIRST_CLASS_CURRENCIES,
  baseCurrencyForRegion,
  currencyPickerList,
  minorDigits,
} from '@/domain/money/currencies';
import {
  decimalStringToScaled,
  minorToDecimalString,
  normalizeDigits,
  parseAmountToMinor,
  ratio,
  roundHalfEven,
} from '@/domain/money/money';

describe('currency table', () => {
  it('has ISO 4217 minor units for first-class currencies', () => {
    expect(minorDigits('SAR')).toBe(2);
    expect(minorDigits('AED')).toBe(2);
    expect(minorDigits('INR')).toBe(2);
    expect(minorDigits('QAR')).toBe(2);
    expect(minorDigits('KWD')).toBe(3);
    expect(minorDigits('BHD')).toBe(3);
    expect(minorDigits('OMR')).toBe(3);
    expect(minorDigits('USD')).toBe(2);
    expect(minorDigits('EUR')).toBe(2);
    expect(minorDigits('GBP')).toBe(2);
  });

  it('covers other 0- and 3-decimal currencies', () => {
    expect(minorDigits('JPY')).toBe(0);
    expect(minorDigits('KRW')).toBe(0);
    expect(minorDigits('JOD')).toBe(3);
    expect(minorDigits('TND')).toBe(3);
    expect(minorDigits('IQD')).toBe(3);
  });

  it('lists 150+ currencies with first-class ones first and no fund codes', () => {
    expect(Object.keys(CURRENCIES).length).toBeGreaterThan(150);
    const list = currencyPickerList();
    expect(list.slice(0, 10).map((c) => c.code)).toEqual([...FIRST_CLASS_CURRENCIES]);
    expect(list.find((c) => c.code === 'USN')).toBeUndefined();
    expect(new Set(list.map((c) => c.code)).size).toBe(list.length);
  });

  it('defines Arabic symbols for SAR and AED', () => {
    expect(CURRENCIES.SAR?.symbolAr).toBe('ر.س');
    expect(CURRENCIES.AED?.symbolAr).toBe('د.إ');
    expect(CURRENCIES.INR?.symbol).toBe('₹');
  });

  it('derives base currency from device region', () => {
    expect(baseCurrencyForRegion('SA')).toBe('SAR');
    expect(baseCurrencyForRegion('ae')).toBe('AED');
    expect(baseCurrencyForRegion('IN')).toBe('INR');
    expect(baseCurrencyForRegion('KW')).toBe('KWD');
    expect(baseCurrencyForRegion('GB', 'GBP')).toBe('GBP');
    expect(baseCurrencyForRegion(null)).toBe('USD');
    expect(baseCurrencyForRegion('ZZ', 'XYZ')).toBe('USD');
  });
});

describe('parseAmountToMinor', () => {
  it('parses 2-decimal amounts', () => {
    expect(parseAmountToMinor('49.99', 'SAR')).toBe(4999);
    expect(parseAmountToMinor('49', 'AED')).toBe(4900);
    expect(parseAmountToMinor('49.5', 'USD')).toBe(4950);
    expect(parseAmountToMinor('.5', 'USD')).toBe(50);
  });

  it('parses 3-decimal currencies', () => {
    expect(parseAmountToMinor('1.250', 'KWD')).toBe(1250);
    expect(parseAmountToMinor('3.5', 'BHD')).toBe(3500);
    expect(parseAmountToMinor('0.999', 'OMR')).toBe(999);
  });

  it('rejects too many decimals', () => {
    expect(parseAmountToMinor('1.2345', 'KWD')).toBeNull();
    expect(parseAmountToMinor('1.234', 'SAR')).toBeNull();
    expect(parseAmountToMinor('1.5', 'JPY')).toBeNull();
  });

  it('accepts grouping separators incl. Indian grouping', () => {
    expect(parseAmountToMinor('1,00,000', 'INR')).toBe(10_000_000);
    expect(parseAmountToMinor('1,234.56', 'USD')).toBe(123456);
  });

  it('accepts Arabic-Indic digits', () => {
    expect(normalizeDigits('١٢٣٫٤٥')).toBe('123.45');
    expect(parseAmountToMinor('٤٩٫٩٩', 'SAR')).toBe(4999);
  });

  it('rejects garbage', () => {
    expect(parseAmountToMinor('', 'USD')).toBeNull();
    expect(parseAmountToMinor('abc', 'USD')).toBeNull();
    expect(parseAmountToMinor('-5', 'USD')).toBeNull();
    expect(parseAmountToMinor('1.2.3', 'USD')).toBeNull();
  });
});

describe('minorToDecimalString', () => {
  it('pads by currency digits', () => {
    expect(minorToDecimalString(5, 'KWD')).toBe('0.005');
    expect(minorToDecimalString(1250, 'BHD')).toBe('1.250');
    expect(minorToDecimalString(4999, 'SAR')).toBe('49.99');
    expect(minorToDecimalString(-50, 'USD')).toBe('-0.50');
    expect(minorToDecimalString(1500, 'JPY')).toBe('1500');
  });
});

describe('roundHalfEven', () => {
  it('rounds half to even', () => {
    expect(roundHalfEven(ratio(5, 2))).toBe(2);
    expect(roundHalfEven(ratio(7, 2))).toBe(4);
    expect(roundHalfEven(ratio(-5, 2))).toBe(-2);
    expect(roundHalfEven(ratio(10, 3))).toBe(3);
    expect(roundHalfEven(ratio(20, 3))).toBe(7);
  });
});

describe('decimalStringToScaled', () => {
  it('scales plain and exponent decimals exactly', () => {
    expect(decimalStringToScaled('3.75', 12)).toBe(3_750_000_000_000n);
    expect(decimalStringToScaled('3.6725', 12)).toBe(3_672_500_000_000n);
    expect(decimalStringToScaled('0.3076', 12)).toBe(307_600_000_000n);
    expect(decimalStringToScaled('1.2e-5', 12)).toBe(12_000_000n);
    expect(decimalStringToScaled('42000', 12)).toBe(42_000_000_000_000_000n);
  });
});
