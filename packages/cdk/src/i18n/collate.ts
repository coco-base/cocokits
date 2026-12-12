import { cacheKey } from '../cache-key';

/** The text matchers of one locale: case and accents are ignored. */
export interface TextMatcher {
  /** Whether `text` holds `search`. An empty `search` matches. */
  readonly contains: (text: string, search: string) => boolean;
  /** Whether `text` begins with `search`. */
  readonly startsWith: (text: string, search: string) => boolean;
  /** Whether `text` ends with `search`. */
  readonly endsWith: (text: string, search: string) => boolean;
  /** Whether `text` and `search` are the same text. */
  readonly equals: (text: string, search: string) => boolean;
}

const collators = new Map<string, Intl.Collator>();

function collatorFor(locale: string, options: Intl.CollatorOptions): Intl.Collator {
  const key = cacheKey(locale, options);
  let collator = collators.get(key);
  if (collator === undefined) {
    collator = new Intl.Collator(locale, options);
    collators.set(key, collator);
  }
  return collator;
}

/**
 * Compares two values for sorting in a locale. Two numbers compare by value, two dates by time, everything else as
 * text with digits compared as numbers and case and accents ignored. The collator is cached by locale.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @param locale - A BCP 47 tag such as `de-DE`.
 * @returns A negative number when `a` comes first, a positive one when `b` does, `0` when they are equal.
 * @example
 * compareValues('item 2', 'item 10', 'en-US'); // negative
 */
export function compareValues(a: unknown, b: unknown, locale: string): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collatorFor(locale, { numeric: true, sensitivity: 'base' }).compare(String(a), String(b));
}

/**
 * Builds the text matchers of a locale. Case and accents are ignored (`'Café'` matches `'cafe'`). The collator is
 * cached by locale.
 *
 * @param locale - A BCP 47 tag such as `en-US`.
 * @returns The matchers `contains`, `startsWith`, `endsWith` and `equals`.
 * @example
 * textMatcher('en-US').contains('Café Noir', 'cafe'); // true
 */
export function textMatcher(locale: string): TextMatcher {
  const same = (a: string, b: string): boolean => collatorFor(locale, { sensitivity: 'base' }).compare(a, b) === 0;
  const anyWindow = (text: string, search: string, from: number, to: number): boolean => {
    for (let start = from; start <= to; start++) {
      if (same(text.slice(start, start + search.length), search)) return true;
    }
    return false;
  };
  return {
    contains: (text, search) => search === '' || anyWindow(text, search, 0, text.length - search.length),
    startsWith: (text, search) => search === '' || anyWindow(text, search, 0, 0),
    endsWith: (text, search) =>
      search === '' || anyWindow(text, search, text.length - search.length, text.length - search.length),
    equals: same,
  };
}
