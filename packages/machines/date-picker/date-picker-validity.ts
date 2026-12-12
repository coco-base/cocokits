import {
  coerceDate,
  isOutOfBounds,
  isWeekend,
  toCalendarDate,
  type CalendarDate,
  type DateRange,
} from '@cocokits/cdk/date';
import type { CalendarDay } from '../calendar';
import type { DatePickerContext, DatePickerInvalidReason } from './date-picker.types';

const two = (number: number): string => String(number).padStart(2, '0');

const nativeDay = (day: CalendarDate): Date => new Date(day.year, day.month - 1, day.day);

/** The `{ date, iso, weekday, weekend }` a `dayConfig` function gets, as the Calendar gives it. */
function dayInfo(context: DatePickerContext, day: CalendarDate): CalendarDay {
  const date = nativeDay(day);
  return {
    date,
    iso: `${String(day.year).padStart(4, '0')}-${two(day.month)}-${two(day.day)}`,
    weekday: date.getDay() as CalendarDay['weekday'],
    weekend: isWeekend(day, context.locale),
  };
}

/** Whether the function or the day config blocks the day; they judge days only, so a month or year view skips them. */
function isBlocked(context: DatePickerContext, day: CalendarDate): boolean {
  if ((context.minView ?? 'day') !== 'day') return false;
  return (
    context.isDateUnavailable?.(nativeDay(day)) === true ||
    context.dayConfig?.(dayInfo(context, day))?.unavailable === true
  );
}

/** Whether a range holds a blocked day between its two ends. */
function holdsBlockedDay(context: DatePickerContext, start: CalendarDate, end: CalendarDate): boolean {
  if (context.isDateUnavailable === undefined && context.dayConfig === undefined) return false;
  for (let day = start.add({ days: 1 }); day.compare(end) < 0; day = day.add({ days: 1 })) {
    if (isBlocked(context, day)) return true;
  }
  return false;
}

/** The reasons of one date: before `min`, after `max`, blocked. */
function dateReasons(context: DatePickerContext, date: Date): DatePickerInvalidReason[] {
  const day = toCalendarDate(date);
  const min = coerceDate(context.min);
  const max = coerceDate(context.max);
  const reasons: DatePickerInvalidReason[] = [];
  if (min !== null && isOutOfBounds(day, toCalendarDate(min))) reasons.push('before-min');
  if (max !== null && isOutOfBounds(day, null, toCalendarDate(max))) reasons.push('after-max');
  if (isBlocked(context, day)) reasons.push('unavailable');
  return reasons;
}

/**
 * Why the value of a picker is invalid. A complete value is invalid when a day is before `min`, after `max` or
 * blocked, and a range also when its start is after its end or, with `allowNonContiguousRanges` off, when it
 * holds a blocked day. The value is still reported (077 D4); this only decides the invalid state.
 *
 * @param context - The picker.
 * @returns The reasons, each once, in a fixed order. Empty while the value is valid.
 */
export function getInvalidReasons(context: DatePickerContext): readonly DatePickerInvalidReason[] {
  const { value } = context;
  if (value === null) return [];
  if (value instanceof Date) return dateReasons(context, value);
  const range: DateRange = value;
  const found = new Set([...dateReasons(context, range.start), ...dateReasons(context, range.end)]);
  const start = toCalendarDate(range.start);
  const end = toCalendarDate(range.end);
  if (start.compare(end) > 0) found.add('reversed');
  else if (context.allowNonContiguousRanges !== true && holdsBlockedDay(context, start, end)) {
    found.add('contains-unavailable');
  }
  const order: readonly DatePickerInvalidReason[] = [
    'before-min',
    'after-max',
    'unavailable',
    'reversed',
    'contains-unavailable',
  ];
  return order.filter((reason) => found.has(reason));
}
