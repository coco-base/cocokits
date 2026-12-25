const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?$/;

/** Whether the Gregorian calendar has this day (30 February does not exist). No time zone takes part. */
function isCalendarDay(year: number, month: number, day: number): boolean {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Local midnight of a day, under the zone rules of that day. Years 0 to 99 stay as written. */
function localMidnight(year: number, month: number, day: number): Date {
  // `new Date(year, …)` reads years 0 to 99 as 1900 to 1999; `setFullYear` does not.
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date;
}

/**
 * Turns a value into a valid `Date`. It accepts a valid `Date` or an ISO 8601 string.
 *
 * @remarks
 * A date-only string is local midnight; where that midnight does not exist, it moves forward as native `Date` does.
 * A date-time with no offset is local. One with `Z` or an offset is that instant.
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
  if (!dateOnly && !DATE_TIME.test(value)) return null;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (!isCalendarDay(year, month, day)) return null;
  if (dateOnly) return localMidnight(year, month, day);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
