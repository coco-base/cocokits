import { coerceDate, isSameDateValue } from '@cocokits/cdk/date';

/**
 * Whether two values of a date prop are the same instant. Both may be a text, and a value that is no date counts as
 * empty. For the `isSameValue` option of a date model.
 *
 * @internal
 * @param a - A value of the prop.
 * @param b - The value to compare it with.
 * @returns `true` when both are the same instant, or both are empty.
 */
export function isSameDateInput(a: unknown, b: unknown): boolean {
  return isSameDateValue(coerceDate(a), coerceDate(b));
}
