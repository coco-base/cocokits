import type { DateRange } from '@cocokits/cdk/date';
import { coerceDate } from '@cocokits/cdk/date';
import type { DatePickerValue } from '@cocokits/machines/date-picker';

/** A copy of a value, so a report never shares a `Date` with the model. */
export const copy = <D extends Date | DateRange | null>(value: D): D => {
  if (value === null) return value;
  if (value instanceof Date) return new Date(value.getTime()) as D;
  return { start: new Date(value.start.getTime()), end: new Date(value.end.getTime()) } as D;
};

/** The date of a Date picker; `null` for a range. */
export const dateOf = (value: DatePickerValue): Date | null => (value instanceof Date ? value : null);

/** The range of a range picker; `null` for a date. */
export const rangeOf = (value: DatePickerValue): DateRange | null => (value instanceof Date ? null : value);

/** The times of a value as a text: two values with the same times are the same value. */
export const timeKey = (value: DatePickerValue): string =>
  (value === null || value instanceof Date ? [value] : [value.start, value.end]).map((date) => date?.getTime()).join();

/**
 * The value as a `Date` or a range of two `Date`s. An ISO text is read as a date; anything else is `null`.
 *
 * @param range - Whether the picker is a range picker.
 * @param value - What the model holds.
 * @returns The value, or `null`.
 */
export function coerceValue(range: boolean, value: unknown): DatePickerValue {
  if (!range) return coerceDate(value);
  const { start, end } = (value ?? {}) as Partial<DateRange>;
  const [from, to] = [coerceDate(start), coerceDate(end)];
  return from && to ? { start: from, end: to } : null;
}
