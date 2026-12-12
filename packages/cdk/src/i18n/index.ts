import { NumberFormatter, NumberParser } from '@internationalized/number';
import type { NumberFormatOptions as PeerOptions } from '@internationalized/number';
import { cacheKey } from '../cache-key';

/** Options of the number functions: the options of `Intl.NumberFormat`. */
export type NumberFormatOptions = Intl.NumberFormatOptions;

const formatters = new Map<string, NumberFormatter>();
const parsers = new Map<string, NumberParser>();

function cached<T>(cache: Map<string, T>, locale: string, options: object | undefined, create: () => T): T {
  const key = cacheKey(locale, options);
  let value = cache.get(key);
  if (value === undefined) {
    value = create();
    cache.set(key, value);
  }
  return value;
}

/**
 * Formats a number for a locale. The formatter is cached by locale and options, so repeated calls cost one
 * construction.
 *
 * @param value - The number to format.
 * @param locale - A BCP 47 tag such as `de-DE`.
 * @param options - Options of `Intl.NumberFormat`.
 * @returns The formatted text.
 * @example
 * formatNumber(1234.5, 'de-DE'); // '1.234,5'
 */
export function formatNumber(value: number, locale: string, options?: NumberFormatOptions): string {
  return cached(
    formatters,
    locale,
    options,
    () => new NumberFormatter(locale, options as PeerOptions | undefined),
  ).format(value);
}

function parserFor(locale: string, options: NumberFormatOptions | undefined): NumberParser {
  return cached(parsers, locale, options, () => new NumberParser(locale, options as PeerOptions | undefined));
}

/**
 * Parses the number a text means in a locale and options. Accepts the locale's group and decimal separators and the
 * digit systems of the peer; `style: 'percent'` returns the fraction (`'50 %'` is `0.5`).
 *
 * @param text - The text to parse.
 * @param locale - A BCP 47 tag such as `de-DE`.
 * @param options - Options of `Intl.NumberFormat`.
 * @returns The number, or `null` for an empty text or no number.
 * @example
 * parseNumber('1.234,5', 'de-DE'); // 1234.5
 */
export function parseNumber(text: string, locale: string, options?: NumberFormatOptions): number | null {
  if (text.trim() === '') return null;
  const value = parserFor(locale, options).parse(text);
  return Number.isNaN(value) ? null : value;
}

/**
 * Whether the text can still become a number while the user types, such as a lone minus sign or a trailing decimal
 * separator.
 *
 * @param text - The text typed so far.
 * @param locale - A BCP 47 tag such as `de-DE`.
 * @param options - Options of `Intl.NumberFormat`, plus `minValue` and `maxValue` to rule out signs and a range.
 * @returns `true` when more typing can make the text a valid number.
 * @example
 * isPartialNumber('-', 'en-US'); // true
 */
export function isPartialNumber(
  text: string,
  locale: string,
  options?: NumberFormatOptions & { readonly minValue?: number; readonly maxValue?: number },
): boolean {
  const { minValue, maxValue, ...formatOptions } = options ?? {};
  return parserFor(locale, formatOptions).isValidPartialNumber(text, minValue, maxValue);
}

export { compareValues, textMatcher } from './collate';
export type { TextMatcher } from './collate';
