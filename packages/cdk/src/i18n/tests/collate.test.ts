import { afterEach, describe, expect, it, vi } from 'vitest';
import { CACHE_LIMIT } from '../../cache-key';
import { compareValues, textMatcher } from '../index';

describe('compareValues', () => {
  it.each([
    { name: 'numbers by value', a: 2, b: 10, locale: 'en-US', sign: -1 },
    { name: 'dates by time', a: new Date(2020, 0, 2), b: new Date(2020, 0, 1), locale: 'en-US', sign: 1 },
    { name: 'digits as numbers', a: 'item 2', b: 'item 10', locale: 'en-US', sign: -1 },
    { name: 'case and accents ignored', a: 'Cafe', b: 'café', locale: 'en-US', sign: 0 },
    { name: 'ä before z in de-DE', a: 'ä', b: 'z', locale: 'de-DE', sign: -1 },
    { name: 'ä after z in sv-SE', a: 'ä', b: 'z', locale: 'sv-SE', sign: 1 },
  ])('$name', ({ a, b, locale, sign }) => {
    expect(Math.sign(compareValues(a, b, locale))).toBe(sign);
  });
});

describe('textMatcher', () => {
  const match = textMatcher('en-US');

  it.each([
    { fn: 'contains', text: 'Café Noir', search: 'cafe', hit: true },
    { fn: 'contains', text: 'Café Noir', search: 'NOIR', hit: true },
    { fn: 'contains', text: 'Café Noir', search: 'tea', hit: false },
    { fn: 'startsWith', text: 'Café Noir', search: 'cafe', hit: true },
    { fn: 'startsWith', text: 'Café Noir', search: 'noir', hit: false },
    { fn: 'endsWith', text: 'Café Noir', search: 'NOIR', hit: true },
    { fn: 'endsWith', text: 'Café Noir', search: 'cafe', hit: false },
    { fn: 'equals', text: 'ABC', search: 'abc', hit: true },
    { fn: 'equals', text: 'ABC', search: 'ab', hit: false },
  ] as const)('$fn($text, $search) is $hit', ({ fn, text, search, hit }) => {
    expect(match[fn](text, search)).toBe(hit);
  });

  it('matches an empty search', () => {
    expect(match.contains('abc', '')).toBe(true);
  });
});

describe('collator cache', () => {
  afterEach(() => vi.restoreAllMocks());

  it('builds one collator for two calls with one locale', () => {
    const spy = vi.spyOn(Intl, 'Collator');
    compareValues('a', 'b', 'fr-CA');
    compareValues('b', 'a', 'fr-CA');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('drops the least recently used locale when full and keeps one used just before', () => {
    const locale = (n: number) => `en-u-ca-x${String(n).padStart(3, '0')}`;
    const spy = vi.spyOn(Intl, 'Collator');
    for (let n = 0; n < CACHE_LIMIT; n += 1) compareValues('a', 'b', locale(n));
    compareValues('a', 'b', locale(0));
    compareValues('a', 'b', locale(CACHE_LIMIT));
    const before = spy.mock.calls.length;
    compareValues('a', 'b', locale(0));
    expect(spy.mock.calls.length - before).toBe(0);
    compareValues('a', 'b', locale(1));
    expect(spy.mock.calls.length - before).toBe(1);
  });

  it('builds no collator at import', async () => {
    vi.resetModules();
    const spy = vi.spyOn(Intl, 'Collator');
    await import('../index');
    expect(spy).not.toHaveBeenCalled();
  });
});
