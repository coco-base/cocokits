import { NumberFormatter } from '@internationalized/number';
import { describe, expect, it, vi } from 'vitest';
import { CACHE_LIMIT } from '../../cache-key';
import * as entry from '../index';
import { formatNumber, isPartialNumber, parseNumber } from '../index';

vi.mock('@internationalized/number', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@internationalized/number')>();
  return {
    ...actual,
    NumberFormatter: vi.fn(function (...args: ConstructorParameters<typeof actual.NumberFormatter>) {
      return new actual.NumberFormatter(...args);
    }),
  };
});

const constructions = () => vi.mocked(NumberFormatter).mock.calls.length;
const plain = (text: string) => text.replace(/[\s\u202f]/g, ' ');

describe('@cocokits/cdk/i18n', () => {
  it('loads its entry point', () => {
    expect(entry).toBeDefined();
  });
});

describe('formatNumber', () => {
  it.each([
    { locale: 'en-US', options: undefined, value: 1234.5, text: '1,234.5' },
    { locale: 'de-DE', options: undefined, value: 1234.5, text: '1.234,5' },
    { locale: 'fa-IR', options: undefined, value: 1234.5, text: '۱٬۲۳۴٫۵' },
    { locale: 'en-US', options: { style: 'percent' }, value: 0.5, text: '50%' },
    { locale: 'de-DE', options: { style: 'percent' }, value: 0.5, text: '50 %' },
    { locale: 'fa-IR', options: { style: 'percent' }, value: 0.5, text: '۵۰٪' },
    { locale: 'en-US', options: { style: 'currency', currency: 'USD' }, value: 1234.5, text: '$1,234.50' },
    { locale: 'de-DE', options: { style: 'currency', currency: 'EUR' }, value: 1234.5, text: '1.234,50 €' },
  ] as const)('formats $value in $locale $options', ({ locale, options, value, text }) => {
    expect(plain(formatNumber(value, locale, options))).toBe(plain(text));
  });
});

describe('formatter cache', () => {
  const key = (n: number) => ({ maximumFractionDigits: n });

  it('constructs one formatter for the same locale and options', () => {
    const before = constructions();
    formatNumber(1, 'en-GB', { minimumIntegerDigits: 3 });
    formatNumber(2, 'en-GB', { minimumIntegerDigits: 3 });
    expect(constructions() - before).toBe(1);
  });

  it('drops the least recently used key when full and keeps one used just before', () => {
    for (let n = 0; n < CACHE_LIMIT; n += 1) formatNumber(1, 'sv-SE', key(n));
    formatNumber(1, 'sv-SE', key(0));
    formatNumber(1, 'sv-SE', key(CACHE_LIMIT));
    const before = constructions();
    formatNumber(1, 'sv-SE', key(0));
    expect(constructions() - before).toBe(0);
    formatNumber(1, 'sv-SE', key(1));
    expect(constructions() - before).toBe(1);
  });
});

describe('parseNumber', () => {
  it.each([
    { name: 'empty', text: '', locale: 'en-US', value: null },
    { name: 'spaces', text: '   ', locale: 'en-US', value: null },
    { name: 'grouped', text: '1,234.5', locale: 'en-US', value: 1234.5 },
    { name: 'grouped de-DE', text: '1.234,5', locale: 'de-DE', value: 1234.5 },
    { name: 'decimal comma', text: '1,5', locale: 'de-DE', value: 1.5 },
    { name: 'Arabic-Indic digits', text: '۱۲۳', locale: 'fa-IR', value: 123 },
    { name: 'minus only', text: '-', locale: 'en-US', value: null },
    { name: 'letters', text: 'abc', locale: 'en-US', value: null },
    { name: 'trailing separator', text: '12.', locale: 'en-US', value: 12 },
  ])('$name', ({ text, locale, value }) => {
    expect(parseNumber(text, locale)).toBe(value);
  });

  it('reads percent as a fraction', () => {
    expect(parseNumber('50 %', 'de-DE', { style: 'percent' })).toBe(0.5);
    expect(parseNumber('50 %', 'en-US', { style: 'percent' })).toBe(0.5);
  });
});

describe('isPartialNumber', () => {
  it.each([
    { name: 'empty', text: '', locale: 'en-US', partial: true },
    { name: 'grouped', text: '1,234', locale: 'en-US', partial: true },
    { name: 'decimal comma', text: '1,', locale: 'de-DE', partial: true },
    { name: 'Arabic-Indic digits', text: '۱۲', locale: 'fa-IR', partial: true },
    { name: 'minus only', text: '-', locale: 'en-US', partial: true },
    { name: 'trailing separator', text: '12.', locale: 'en-US', partial: true },
    { name: 'letters', text: 'abc', locale: 'en-US', partial: false },
  ])('$name', ({ text, locale, partial }) => {
    expect(isPartialNumber(text, locale)).toBe(partial);
  });

  it('refuses a lone minus when minValue is 0', () => {
    expect(isPartialNumber('-', 'en-US', { minValue: 0 })).toBe(false);
  });
});
