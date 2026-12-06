const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?$/;

/**
 * Turns a value into a valid `Date`. It accepts a valid `Date` or an ISO 8601 string.
 *
 * @remarks
 * A date-only string is local midnight. A date-time with no offset is local. One with `Z` or an offset is that instant.
 *
 * @param value - Any value.
 * @returns A new `Date`, or `null` for anything else and for an invalid `Date`.
 * @example
 * coerceDate('2026-12-06'); // 6 December 2026, local midnight
 * coerceDate('not a date'); // null
 */
export function coerceDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  if (typeof value !== 'string') return null;
  const dateOnly = DATE_ONLY.exec(value);
  if (dateOnly) {
    const [year, month, day] = [Number(dateOnly[1]), Number(dateOnly[2]), Number(dateOnly[3])];
    const date = new Date(year, month - 1, day);
    // A day that does not exist (February 30) rolls over; reject it.
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
  }
  if (!DATE_TIME.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
