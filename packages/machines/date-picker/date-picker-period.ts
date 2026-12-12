import { coerceDate, toCalendarDate, toLocaleCalendar, withDatePart } from '@cocokits/cdk/date';
import type { CalendarView } from '../calendar';
import type { EditableUnit } from '../date-field';
import type { DatePickerContext } from './date-picker.types';

/** The units a field shows for a finest view: the year, the month and the day, down to that view. */
export const UNITS_BY_VIEW: Readonly<Record<CalendarView, readonly EditableUnit[]>> = {
  day: ['year', 'month', 'day'],
  month: ['year', 'month'],
  year: ['year'],
};

/**
 * The day a month or year field reports. The field builds a date that keeps the day of the old value; the
 * Calendar gives a picked month or year its first day (the first day in the display calendar, the old time kept,
 * clamped to `min`), so a typed period gives the same value as a picked one. A period that lies wholly
 * outside `min` or `max` cannot be picked; typed, it gives its first day, unclamped, and the picker is invalid.
 *
 * @param context - The picker; its `minView`, `locale`, `min` and `max` decide.
 * @param date - What the field reported: the typed year and month on the day of the old value.
 * @returns `date` itself for the view `'day'`; else the first day of its period with the time of `date`, or `min`
 *   when the period starts before `min` and ends on or after it.
 */
export function getPeriodStart(context: DatePickerContext, date: Date): Date {
  const view = context.minView ?? 'day';
  if (view === 'day') return date;
  const shown = toLocaleCalendar(toCalendarDate(date), context.locale);
  const first = view === 'year' ? shown.set({ month: 1, day: 1 }) : shown.set({ day: 1 });
  const last = first.add(view === 'year' ? { years: 1 } : { months: 1 }).subtract({ days: 1 });
  const minDate = coerceDate(context.min);
  const min = minDate === null ? null : toCalendarDate(minDate);
  // A period that starts after `max` is wholly outside; one that starts inside it needs no clamp to `max`.
  const clamped = min !== null && first.compare(min) < 0 && last.compare(min) >= 0;
  return withDatePart(date, min !== null && clamped ? min : first);
}
