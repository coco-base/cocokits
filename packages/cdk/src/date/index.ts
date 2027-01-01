import {
  CalendarDate as PeerCalendarDate,
  DateFormatter,
  GregorianCalendar,
  Time as PeerTime,
  createCalendar,
  getLocalTimeZone,
  isWeekend as peerIsWeekend,
  startOfMonth,
  startOfWeek,
  getWeeksInMonth,
  today as peerToday,
  toCalendar,
} from '@internationalized/date';
import type { CalendarIdentifier, DayOfWeek as PeerDayOfWeek } from '@internationalized/date';
import { cached } from '../cache-key';

export { coerceDate } from './coerce-date';
/** A day with no time or time zone, in any calendar. It is the date type of the peer `@internationalized/date`. */
export type CalendarDate = PeerCalendarDate;
/** A time of day with no date or time zone. It is the time type of the peer `@internationalized/date`. */
export type Time = PeerTime;

/**
 * A day of the week as a number.
 *
 * @cckValue 0 - Sunday.
 * @cckValue 1 - Monday.
 * @cckValue 2 - Tuesday.
 * @cckValue 3 - Wednesday.
 * @cckValue 4 - Thursday.
 * @cckValue 5 - Friday.
 * @cckValue 6 - Saturday.
 */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** A range of two values, both included. */
export interface DateRange<T = Date> {
  readonly start: T;
  readonly end: T;
}

/** Whether the value is a range and not a date. */
const isRange = (value: Date | DateRange): value is DateRange => !(value instanceof Date);

/**
 * Whether two date values are the same: both `null`, two dates of the same time, or two ranges with the same start
 * and end times. Two `Date` objects of one time are the same value; a date and a range never are.
 *
 * @param a - A date, a range or `null`.
 * @param b - The value to compare it with.
 * @returns `true` when both are the same value.
 * @example
 * isSameDateValue(new Date(2026, 11, 6), new Date(2026, 11, 6)); // true
 */
export function isSameDateValue(a: Date | DateRange | null, b: Date | DateRange | null): boolean {
  if (a === null || b === null) return a === b;
  if (isRange(a)) return isRange(b) && isSameDateValue(a.start, b.start) && isSameDateValue(a.end, b.end);
  return !isRange(b) && a.getTime() === b.getTime();
}

/** Options of the date formatters: the options of `Intl.DateTimeFormat`. */
export type DateFormatOptions = Intl.DateTimeFormatOptions;

const PEER_WEEKDAYS: readonly PeerDayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const gregorian = new GregorianCalendar();

/**
 * The local day of a `Date` in the Gregorian calendar.
 *
 * @param date - The date to read.
 * @returns The day, with no time.
 * @example
 * toCalendarDate(new Date(2026, 11, 6)); // 2026-12-06
 */
export function toCalendarDate(date: Date): CalendarDate {
  return new PeerCalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/**
 * The local time of day of a `Date`.
 *
 * @param date - The date to read.
 * @returns The time, with no day.
 * @example
 * toTime(new Date(2026, 11, 6, 14, 30)); // 14:30
 */
export function toTime(date: Date): Time {
  return new PeerTime(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}

/**
 * A Gregorian date.
 *
 * @param year - The year.
 * @param month - The month, 1 to 12.
 * @param day - The day of the month.
 * @returns The day, with no time.
 * @example
 * createCalendarDate(2026, 12, 6);
 */
export function createCalendarDate(year: number, month: number, day: number): CalendarDate {
  return new PeerCalendarDate(year, month, day);
}

/**
 * A time of day.
 *
 * @param hour - The hour, 0 to 23.
 * @param minute - The minute, 0 to 59.
 * @param second - The second, 0 to 59.
 * @param millisecond - The millisecond, 0 to 999.
 * @returns The time, with no day.
 * @example
 * createTime(14, 30);
 */
export function createTime(hour: number, minute = 0, second = 0, millisecond = 0): Time {
  return new PeerTime(hour, minute, second, millisecond);
}

/**
 * Gives a date the day of `day` and keeps the time of `target`. Reads and writes local time and never mutates; a
 * local time that does not exist (DST gap) moves forward as native `Date` does.
 *
 * @param target - The date whose time is kept, or `null` for 00:00:00.000.
 * @param day - The day to take, in any calendar.
 * @returns A new `Date`.
 * @example
 * withDatePart(new Date(2026, 0, 1, 9, 30), createCalendarDate(2026, 12, 6)); // 6 December 2026, 09:30
 */
export function withDatePart(target: Date | null, day: CalendarDate): Date {
  const { year, month, day: dayOfMonth } = toCalendar(day, gregorian);
  const result = target ? new Date(target.getTime()) : new Date(2000, 0, 1);
  if (!target) result.setHours(0, 0, 0, 0);
  result.setFullYear(year, month - 1, dayOfMonth);
  return result;
}

/**
 * Gives a date the time of `time` and keeps the day of `target`. Reads and writes local time and never mutates.
 *
 * @param target - The date whose day is kept, or `null` for today.
 * @param time - The time to take.
 * @returns A new `Date`.
 * @example
 * withTimePart(new Date(2026, 11, 6), createTime(14, 30)); // 6 December 2026, 14:30
 */
export function withTimePart(target: Date | null, time: Time): Date {
  const result = target ? new Date(target.getTime()) : new Date();
  result.setHours(time.hour, time.minute, time.second, time.millisecond);
  return result;
}

/**
 * Today in the local time zone, Gregorian. It reads the clock on each call.
 *
 * @returns The day of today, with no time.
 * @example
 * const day = today();
 */
export function today(): CalendarDate {
  return peerToday(getLocalTimeZone());
}

/**
 * The date in the calendar the locale uses: `'fa-IR'` gives a Persian date.
 *
 * @param date - The day to convert, in any calendar.
 * @param locale - A BCP 47 tag such as `fa-IR`.
 * @returns The same day in the calendar of the locale.
 * @example
 * toLocaleCalendar(createCalendarDate(2026, 12, 6), 'fa-IR'); // 15 Azar 1405
 */
export function toLocaleCalendar(date: CalendarDate, locale: string): CalendarDate {
  const identifier = new Intl.DateTimeFormat(locale).resolvedOptions().calendar as CalendarIdentifier;
  return toCalendar(date, createCalendar(identifier));
}

/**
 * The weeks that show a month: whole weeks of seven days in the calendar of `month`, with the days of the
 * neighboring months.
 *
 * @param month - Any day of the month, in the calendar to show.
 * @param locale - A BCP 47 tag; it sets the first day of the week unless `firstDayOfWeek` is given.
 * @param firstDayOfWeek - 0 (Sunday) to 6 (Saturday).
 * @returns The weeks, each with seven days.
 * @example
 * const weeks = getMonthGrid(createCalendarDate(2026, 12, 1), 'en-US');
 */
export function getMonthGrid(
  month: CalendarDate,
  locale: string,
  firstDayOfWeek?: DayOfWeek,
): readonly (readonly CalendarDate[])[] {
  const first = firstDayOfWeek === undefined ? undefined : PEER_WEEKDAYS[firstDayOfWeek];
  const weeks = getWeeksInMonth(month, locale, first);
  const start = startOfWeek(startOfMonth(month), locale, first);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => start.add({ days: week * 7 + day })),
  );
}

/**
 * Whether the day is part of the locale's weekend.
 *
 * @param date - The day to check.
 * @param locale - A BCP 47 tag; the weekend differs by region.
 * @returns `true` for a weekend day.
 * @example
 * isWeekend(createCalendarDate(2026, 12, 5), 'en-US'); // true
 */
export function isWeekend(date: CalendarDate, locale: string): boolean {
  return peerIsWeekend(date, locale);
}

/**
 * Whether the date is before `min` or after `max`. A missing bound is open.
 *
 * @param date - The day to check.
 * @param min - The first day that is allowed, or nothing.
 * @param max - The last day that is allowed, or nothing.
 * @returns `true` when the day is outside the bounds.
 * @example
 * isOutOfBounds(createCalendarDate(2026, 12, 6), createCalendarDate(2026, 12, 10)); // true
 */
export function isOutOfBounds(date: CalendarDate, min?: CalendarDate | null, max?: CalendarDate | null): boolean {
  return (min != null && date.compare(min) < 0) || (max != null && date.compare(max) > 0);
}

const formatters = new Map<string, DateFormatter>();

function formatterFor(locale: string, options: DateFormatOptions): DateFormatter {
  return cached(formatters, locale, options, () => new DateFormatter(locale, options));
}

function toNativeDate(value: Date | CalendarDate | Time): Date {
  if (value instanceof Date) return value;
  if (value instanceof PeerTime) return new Date(2000, 0, 1, value.hour, value.minute, value.second, value.millisecond);
  return value.toDate(getLocalTimeZone());
}

/**
 * Formats a date, a day or a time of day. The formatter is cached by locale and options.
 *
 * @param value - A `Date`, a `CalendarDate` (its local midnight) or a `Time` (on an arbitrary day).
 * @param locale - A BCP 47 tag such as `fa-IR`; the locale's calendar is used.
 * @param options - Options of `Intl.DateTimeFormat`.
 * @returns The formatted text.
 * @example
 * formatDate(new Date(2026, 11, 6), 'de-DE', { dateStyle: 'long' }); // '6. Dezember 2026'
 */
export function formatDate(value: Date | CalendarDate | Time, locale: string, options: DateFormatOptions): string {
  return formatterFor(locale, options).format(toNativeDate(value));
}

/**
 * Like {@link formatDate}, but returns the parts of the text.
 *
 * @param value - A `Date`, a `CalendarDate` or a `Time`.
 * @param locale - A BCP 47 tag such as `fa-IR`.
 * @param options - Options of `Intl.DateTimeFormat`.
 * @returns The parts, such as the day, the month and the literal text between them.
 * @example
 * formatDateToParts(new Date(2026, 11, 6), 'en-US', { month: 'long' }); // [{ type: 'month', value: 'December' }]
 */
export function formatDateToParts(
  value: Date | CalendarDate | Time,
  locale: string,
  options: DateFormatOptions,
): Intl.DateTimeFormatPart[] {
  return formatterFor(locale, options).formatToParts(toNativeDate(value));
}
