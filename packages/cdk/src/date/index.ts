import {
  CalendarDate,
  DateFormatter,
  GregorianCalendar,
  Time,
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
import { cacheKey } from '../cache-key';

export { coerceDate } from './coerce-date';
export type { CalendarDate, Time } from '@internationalized/date';

/** A day of the week; 0 is Sunday. */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** A range of two values, both included. */
export interface DateRange<T = Date> {
  readonly start: T;
  readonly end: T;
}
/** Options of the date formatters: the options of `Intl.DateTimeFormat`. */
export type DateFormatOptions = Intl.DateTimeFormatOptions;

const PEER_WEEKDAYS: readonly PeerDayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const gregorian = new GregorianCalendar();

/** The local day of a `Date` in the Gregorian calendar. */
export function toCalendarDate(date: Date): CalendarDate {
  return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** The local time of day of a `Date`. */
export function toTime(date: Date): Time {
  return new Time(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}

/** A Gregorian date; `month` is 1 to 12. */
export function createCalendarDate(year: number, month: number, day: number): CalendarDate {
  return new CalendarDate(year, month, day);
}

/** A time of day. */
export function createTime(hour: number, minute = 0, second = 0, millisecond = 0): Time {
  return new Time(hour, minute, second, millisecond);
}

/**
 * Gives a date the day of `day` and keeps the time of `target`. Reads and writes local time and never mutates; a
 * local time that does not exist (DST gap) moves forward as native `Date` does.
 *
 * @param target - The date whose time is kept, or `null` for 00:00:00.000.
 * @param day - The day to take, in any calendar.
 * @returns A new `Date`.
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
 */
export function withTimePart(target: Date | null, time: Time): Date {
  const result = target ? new Date(target.getTime()) : new Date();
  result.setHours(time.hour, time.minute, time.second, time.millisecond);
  return result;
}

/** Today in the local time zone, Gregorian. Reads the clock on each call. */
export function today(): CalendarDate {
  return peerToday(getLocalTimeZone());
}

/** The date in the calendar the locale uses: `'fa-IR'` gives a Persian date. */
export function toLocaleCalendar(date: CalendarDate, locale: string): CalendarDate {
  const identifier = new Intl.DateTimeFormat(locale).resolvedOptions().calendar as CalendarIdentifier;
  return toCalendar(date, createCalendar(identifier));
}

/**
 * The weeks that show a month: whole weeks of seven days in the calendar of `month`, with the days of the
 * neighbouring months.
 *
 * @param month - Any day of the month, in the calendar to show.
 * @param locale - A BCP 47 tag; it sets the first day of the week unless `firstDayOfWeek` is given.
 * @param firstDayOfWeek - 0 (Sunday) to 6 (Saturday).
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

/** Whether the day is part of the locale's weekend. */
export function isWeekend(date: CalendarDate, locale: string): boolean {
  return peerIsWeekend(date, locale);
}

/** Whether the date is before `min` or after `max`; a missing bound is open. */
export function isOutOfBounds(date: CalendarDate, min?: CalendarDate | null, max?: CalendarDate | null): boolean {
  return (min != null && date.compare(min) < 0) || (max != null && date.compare(max) > 0);
}

const formatters = new Map<string, DateFormatter>();

function formatterFor(locale: string, options: DateFormatOptions): DateFormatter {
  const key = cacheKey(locale, options);
  let formatter = formatters.get(key);
  if (formatter === undefined) {
    formatter = new DateFormatter(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

function toNativeDate(value: Date | CalendarDate | Time): Date {
  if (value instanceof Date) return value;
  if (value instanceof Time) return new Date(2000, 0, 1, value.hour, value.minute, value.second, value.millisecond);
  return value.toDate(getLocalTimeZone());
}

/**
 * Formats a date, a day or a time of day. The formatter is cached by locale and options.
 *
 * @param value - A `Date`, a `CalendarDate` (its local midnight) or a `Time` (on an arbitrary day).
 * @param locale - A BCP 47 tag such as `fa-IR`; the locale's calendar is used.
 * @param options - Options of `Intl.DateTimeFormat`.
 */
export function formatDate(value: Date | CalendarDate | Time, locale: string, options: DateFormatOptions): string {
  return formatterFor(locale, options).format(toNativeDate(value));
}

/** Like {@link formatDate}, but returns the parts of the text. */
export function formatDateToParts(
  value: Date | CalendarDate | Time,
  locale: string,
  options: DateFormatOptions,
): Intl.DateTimeFormatPart[] {
  return formatterFor(locale, options).formatToParts(toNativeDate(value));
}
