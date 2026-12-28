import {
  coerceDate,
  createCalendarDate,
  createTime,
  formatDate,
  formatDateToParts,
  toCalendarDate,
  toLocaleCalendar,
  toTime,
  withDatePart,
  withTimePart,
  type CalendarDate,
  type Time,
} from '@cocokits/cdk/date';
import { formatNumber, parseNumber } from '@cocokits/cdk/i18n';
import type {
  EditableUnit,
  SegmentedFieldBound,
  SegmentedFieldContext,
  SegmentedFieldNumbers,
} from './segmented-field.types';

/** One part of the locale's pattern: an editable unit or the fixed text between units. */
export interface LayoutPart {
  readonly unit?: EditableUnit;
  readonly text: string;
  /** How many digits the locale writes a one-digit number with (2 for `05`). */
  readonly pad: number;
}

/** The pattern of a field in a locale. */
export interface Layout {
  readonly parts: readonly LayoutPart[];
  /** The editable units in reading order. */
  readonly order: readonly EditableUnit[];
}

const SAMPLE = new Date(2001, 1, 3, 9, 5, 7);
const layouts = new Map<string, Layout>();
const DATE_UNITS = ['year', 'month', 'day'] as const;

/** Whether the field edits a date unit. */
export const hasDate = (context: SegmentedFieldContext): boolean =>
  DATE_UNITS.some((unit) => context.units.includes(unit));

/** Whether the field edits a time. */
export const hasTime = (context: SegmentedFieldContext): boolean => context.units.includes('hour');

/**
 * The hour cycle the field uses: the author's, else the locale's.
 *
 * @param context - The field.
 * @returns 12 or 24.
 */
export function resolveHourCycle(context: Pick<SegmentedFieldContext, 'hourCycle' | 'locale'>): 12 | 24 {
  if (context.hourCycle !== undefined) return context.hourCycle;
  const cycle = new Intl.DateTimeFormat(context.locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return cycle === 'h11' || cycle === 'h12' ? 12 : 24;
}

/** Whether the hour shows 1 to 12 with a day period. */
export const usesDayPeriod = (context: SegmentedFieldContext): boolean =>
  context.units.includes('hour') && context.units.includes('dayPeriod') && resolveHourCycle(context) === 12;

function formatOptions(context: SegmentedFieldContext): Intl.DateTimeFormatOptions {
  const options: Intl.DateTimeFormatOptions = {};
  if (context.units.includes('year')) options.year = 'numeric';
  if (context.units.includes('month')) options.month = 'numeric';
  if (context.units.includes('day')) options.day = 'numeric';
  if (context.units.includes('hour')) {
    options.hour = 'numeric';
    options.hourCycle = resolveHourCycle(context) === 12 ? 'h12' : 'h23';
    if (context.units.includes('minute')) options.minute = 'numeric';
    if (context.units.includes('second')) options.second = 'numeric';
  }
  return options;
}

const padOf = (text: string): number => {
  const number = parseNumber(text, 'en-US');
  return number !== null && number < 10 ? text.length : 1;
};

/**
 * The pattern of the field in its locale: the units in order with the text between them. White space of a literal
 * is a normal space, so the server and the browser write the same text.
 *
 * @param context - The field.
 * @returns The parts and the order of the editable units.
 */
export function getLayout(context: SegmentedFieldContext): Layout {
  const period = usesDayPeriod(context);
  const key = `${context.locale}|${context.units.join()}|${String(period)}|${String(resolveHourCycle(context))}`;
  let layout = layouts.get(key);
  if (layout === undefined) {
    const parts: LayoutPart[] = [];
    for (const part of formatDateToParts(SAMPLE, context.locale, formatOptions(context))) {
      const unit = part.type as EditableUnit;
      const editable = context.units.includes(unit) && (unit !== 'dayPeriod' || period);
      if (editable) parts.push({ unit, text: part.value, pad: unit === 'dayPeriod' ? 1 : padOf(part.value) });
      else if (part.type === 'literal' || part.type === 'era') {
        parts.push({ text: part.value.replace(/\s/g, ' '), pad: 1 });
      }
    }
    layout = { parts, order: parts.flatMap((part) => (part.unit === undefined ? [] : [part.unit])) };
    layouts.set(key, layout);
  }
  return layout;
}

/**
 * A day of the locale's calendar with the given fields; a field that is left out keeps the value of a base day in
 * 2000, and a day beyond the length of the month is moved to its last day.
 */
function dayOf(
  locale: string,
  fields: {
    readonly year?: number | undefined;
    readonly month?: number | undefined;
    readonly day?: number | undefined;
  },
): CalendarDate {
  const base = toLocaleCalendar(createCalendarDate(2000, 1, 1), locale);
  const defined = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
  return base.set(defined);
}

/**
 * The shown numbers of a value, in the locale's calendar.
 *
 * @param value - The value, or `null` for an empty field.
 * @param context - The field.
 * @returns The number of each unit of the field.
 */
export function valueToNumbers(value: Date | null, context: SegmentedFieldContext): SegmentedFieldNumbers {
  if (value === null) return {};
  const numbers: Partial<Record<EditableUnit, number>> = {};
  const day = toLocaleCalendar(toCalendarDate(value), context.locale);
  for (const unit of DATE_UNITS) if (context.units.includes(unit)) numbers[unit] = day[unit];
  if (hasTime(context)) {
    const hours = value.getHours();
    if (usesDayPeriod(context)) {
      numbers.hour = hours % 12 === 0 ? 12 : hours % 12;
      numbers.dayPeriod = hours >= 12 ? 1 : 0;
    } else numbers.hour = hours;
    if (context.units.includes('minute')) numbers.minute = value.getMinutes();
    if (context.units.includes('second')) numbers.second = value.getSeconds();
  }
  return numbers;
}

/**
 * The value that the numbers of a complete field mean. The date field changes the day and keeps the time of
 * `current`, the time field the opposite; a unit the field does not show keeps its value in `current` (0 when
 * there is none).
 *
 * @param numbers - A number for every unit of the field.
 * @param current - The value now.
 * @param context - The field.
 * @param today - The clock, read by the adapter: the day of a time built from nothing.
 * @returns A new `Date`.
 */
export function numbersToValue(
  numbers: SegmentedFieldNumbers,
  current: Date | null,
  context: SegmentedFieldContext,
  today: Date,
): Date {
  let result = current;
  if (hasDate(context)) {
    // A unit the field does not show keeps the day of the current value (today when there is none).
    const base = toLocaleCalendar(toCalendarDate(current ?? today), context.locale);
    const fields = Object.fromEntries(
      DATE_UNITS.flatMap((unit) => (numbers[unit] === undefined ? [] : [[unit, numbers[unit]]])),
    );
    result = withDatePart(result, base.set(fields));
  }
  if (hasTime(context)) {
    const hour = usesDayPeriod(context) ? ((numbers.hour ?? 0) % 12) + 12 * (numbers.dayPeriod ?? 0) : numbers.hour;
    const kept = (unit: 'minute' | 'second', read: (date: Date) => number): number =>
      numbers[unit] ?? (current === null ? 0 : read(current));
    const time = createTime(
      hour ?? 0,
      kept('minute', (date) => date.getMinutes()),
      kept('second', (date) => date.getSeconds()),
      current?.getMilliseconds() ?? 0,
    );
    result = withTimePart(result ?? today, time);
  }
  return result ?? today;
}

/** The lowest and highest number of a unit, given the numbers around it. */
export function getLimits(
  unit: EditableUnit,
  numbers: SegmentedFieldNumbers,
  context: SegmentedFieldContext,
): { readonly min: number; readonly max: number } {
  switch (unit) {
    case 'year':
      return { min: 1, max: 9999 };
    case 'month': {
      const day = dayOf(context.locale, { year: numbers.year });
      return { min: 1, max: day.calendar.getMonthsInYear(day) };
    }
    case 'day': {
      if (numbers.month === undefined) return { min: 1, max: 31 };
      const day = dayOf(context.locale, { year: numbers.year, month: numbers.month });
      return { min: 1, max: day.calendar.getDaysInMonth(day) };
    }
    case 'hour':
      return usesDayPeriod(context) ? { min: 1, max: 12 } : { min: 0, max: 23 };
    case 'minute':
    case 'second':
      return { min: 0, max: 59 };
    case 'dayPeriod':
      return { min: 0, max: 1 };
  }
}

/**
 * The number an empty unit gets from an arrow key: today's year, month or day; 0 for the time units (12 for an
 * hour with a day period); AM for the day period.
 *
 * @param unit - The empty unit.
 * @param today - The clock, read by the adapter.
 * @param context - The field.
 * @returns The number.
 */
export function seedNumber(unit: EditableUnit, today: Date, context: SegmentedFieldContext): number {
  if (unit === 'year' || unit === 'month' || unit === 'day') {
    return toLocaleCalendar(toCalendarDate(today), context.locale)[unit];
  }
  return unit === 'hour' && usesDayPeriod(context) ? 12 : 0;
}

const periodTexts = new Map<string, readonly [string, string]>();

/**
 * The AM and PM texts of a locale.
 *
 * @param locale - A BCP 47 tag.
 * @returns The text of AM, then of PM.
 */
export function getDayPeriodTexts(locale: string): readonly [string, string] {
  let texts = periodTexts.get(locale);
  if (texts === undefined) {
    const read = (hour: number): string =>
      formatDateToParts(new Date(2001, 1, 3, hour), locale, { hour: 'numeric', hourCycle: 'h12' }).find(
        (part) => part.type === 'dayPeriod',
      )?.value ?? (hour < 12 ? 'AM' : 'PM');
    texts = [read(9), read(15)];
    periodTexts.set(locale, texts);
  }
  return texts;
}

/**
 * The half of the day that a text names: one letter, or the whole text as an input method sends it.
 *
 * @remarks
 * Some locales start both texts with the same letters, such as "de." and "du.". These letters alone name nothing.
 *
 * @param text - The typed text.
 * @param locale - A BCP 47 tag.
 * @returns `0` for AM, `1` for PM, `null` when the text does not tell.
 */
export function readDayPeriod(text: string, locale: string): 0 | 1 | null {
  const plain = (value: string): string => value.normalize('NFKC').toLocaleLowerCase(locale).trim();
  const typed = plain(text);
  const [am, pm] = getDayPeriodTexts(locale).map(plain) as [string, string];
  if (typed === am) return 0;
  if (typed === pm) return 1;
  const startsAm = am.startsWith(typed);
  if (startsAm !== pm.startsWith(typed)) return startsAm ? 0 : 1;
  if (startsAm) return null;
  // The text is written in another way, such as "a.m.": the first letter that differs between AM and PM decides.
  const amLetters = Array.from(am);
  const pmLetters = Array.from(pm);
  let at = 0;
  while (at < amLetters.length && amLetters[at] === pmLetters[at]) at += 1;
  const shared = amLetters.slice(0, at).join('');
  const letters = Array.from(typed.startsWith(shared) ? typed.slice(shared.length) : typed);
  const found = letters.find((letter) => letter === amLetters[at] || letter === pmLetters[at]);
  if (found === undefined) return null;
  return found === amLetters[at] ? 0 : 1;
}

/**
 * The digits of a typed text or a number, in the digits of the locale.
 *
 * @param digits - A number, or typed ASCII digits (a leading zero stays).
 * @param locale - A BCP 47 tag.
 * @param pad - The least number of digits.
 * @returns The text.
 */
export function formatDigits(digits: number | string, locale: string, pad = 1): string {
  const text = String(digits);
  return formatNumber(Number(text), locale, {
    useGrouping: false,
    minimumIntegerDigits: Math.max(pad, typeof digits === 'string' ? text.length : 1),
  });
}

/**
 * The name of a month in the calendar of the locale ("December").
 *
 * @param month - The month number.
 * @param numbers - The numbers around it (the year).
 * @param context - The field.
 * @returns The long name.
 */
export function getMonthName(month: number, numbers: SegmentedFieldNumbers, context: SegmentedFieldContext): string {
  const day = dayOf(context.locale, { year: numbers.year, month, day: 1 });
  return formatDate(day, context.locale, { month: 'long' });
}

const TIME_BOUND = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

function parseBound(bound: SegmentedFieldBound): Date | Time | null {
  if (bound === null || bound === undefined) return null;
  if (typeof bound === 'string') {
    const time = TIME_BOUND.exec(bound);
    if (time) return createTime(Number(time[1]), Number(time[2]), Number(time[3] ?? 0));
  }
  return coerceDate(bound);
}

/** Compares the value with a bound: a calendar day for a date field, the time of day for a time field. */
function compareToBound(value: Date, bound: Date | Time, context: SegmentedFieldContext): number {
  const withSeconds = (time: Time): Time => createTime(time.hour, time.minute, time.second);
  if (!(bound instanceof Date)) return hasTime(context) ? withSeconds(toTime(value)).compare(bound) : 0;
  if (hasDate(context) && hasTime(context)) return value.getTime() - bound.getTime();
  if (hasDate(context)) return toCalendarDate(value).compare(toCalendarDate(bound));
  return withSeconds(toTime(value)).compare(withSeconds(toTime(bound)));
}

/**
 * Whether a value is below `min` or above `max`.
 *
 * @param value - The value.
 * @param context - The field, with its bounds.
 * @returns `true` when it is outside.
 */
export function isOutOfRange(value: Date | null, context: SegmentedFieldContext): boolean {
  if (value === null) return false;
  const min = parseBound(context.min);
  const max = parseBound(context.max);
  return (
    (min !== null && compareToBound(value, min, context) < 0) ||
    (max !== null && compareToBound(value, max, context) > 0)
  );
}

const two = (number: number): string => String(number).padStart(2, '0');

/**
 * The text of the hidden input: Gregorian and local, `YYYY-MM-DD` for a date, `HH:mm` or `HH:mm:ss` for a time.
 *
 * @param value - The value.
 * @param context - The field.
 * @returns The text, `''` for `null`.
 */
export function getHiddenInputText(value: Date | null, context: SegmentedFieldContext): string {
  if (value === null) return '';
  const day = hasDate(context)
    ? `${String(value.getFullYear()).padStart(4, '0')}-${two(value.getMonth() + 1)}-${two(value.getDate())}`
    : '';
  if (!hasTime(context)) return day;
  const seconds = context.units.includes('second') ? `:${two(value.getSeconds())}` : '';
  const time = `${two(value.getHours())}:${two(value.getMinutes())}${seconds}`;
  return day === '' ? time : `${day}T${time}`;
}
