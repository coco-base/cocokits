import {
  getMonthGrid,
  toCalendarDate,
  toLocaleCalendar,
  withDatePart,
  type CalendarDate,
  type DayOfWeek,
} from '@cocokits/cdk/date';
import type { CalendarState, CalendarView } from './calendar.types';

/** Years in one page of the year view. */
export const YEARS_PER_PAGE = 24;
/** Cells per row of the month and year views. */
export const CELLS_PER_ROW = 4;

const VIEW_ORDER: readonly CalendarView[] = ['day', 'month', 'year'];

/** The view that is shown: the larger of `view` and `minView` (order day, month, year). */
export function shownView(state: Pick<CalendarState, 'view' | 'minView'>): CalendarView {
  const view = state.view ?? 'day';
  const min = state.minView ?? 'day';
  return VIEW_ORDER.indexOf(view) < VIEW_ORDER.indexOf(min) ? min : view;
}

/** A number that orders days: `YYYYMMDD` of the local day. */
export function dayKey(date: Date): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

/** The Gregorian `YYYY-MM-DD` of the local day. */
export function isoOf(date: Date): string {
  const pad = (value: number, length: number): string => String(value).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** The day of a `Date` in the display calendar of the locale. */
export function displayDay(date: Date, locale: string): CalendarDate {
  return toLocaleCalendar(toCalendarDate(date), locale);
}

/** The local midnight of a day in any calendar. */
export function nativeDay(day: CalendarDate): Date {
  return withDatePart(null, day);
}

/** The local midnight of a `Date`. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** The day `count` days after `date`, at local midnight. */
export function addDays(date: Date, count: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + count);
}

/** Orders two days. */
export function compareDays(a: Date, b: Date): number {
  return dayKey(a) - dayKey(b);
}

/** Moves `date` into `min` .. `max`. A missing bound is open. */
export function clampDate(date: Date, min?: Date | null, max?: Date | null): Date {
  if (min != null && dayKey(date) < dayKey(min)) return startOfDay(min);
  if (max != null && dayKey(date) > dayKey(max)) return startOfDay(max);
  return date;
}

/** The first day of the month of a display day. */
export function monthStart(day: CalendarDate): CalendarDate {
  return day.set({ day: 1 });
}

/** The first day of the display year. */
export function yearStart(day: CalendarDate): CalendarDate {
  return day.set({ month: 1, day: 1 });
}

/** The first display year of the page of 24 years that holds `year`: a multiple of 24. */
export function pageStartYear(year: number): number {
  return year - (((year % YEARS_PER_PAGE) + YEARS_PER_PAGE) % YEARS_PER_PAGE);
}

/** The first day of the week: the config, else the locale's. */
export function firstDayOf(state: Pick<CalendarState, 'locale' | 'firstDayOfWeek'>, month: CalendarDate): DayOfWeek {
  if (state.firstDayOfWeek !== undefined) return state.firstDayOfWeek;
  const first = getMonthGrid(month, state.locale)[0]?.[0];
  return (first === undefined ? 0 : nativeDay(first).getDay()) as DayOfWeek;
}

/** The weeks of a display month; six when `fixedWeeks`. */
export function weeksOf(
  month: CalendarDate,
  locale: string,
  firstDayOfWeek: DayOfWeek | undefined,
  fixedWeeks: boolean,
): readonly (readonly CalendarDate[])[] {
  const weeks = [...getMonthGrid(month, locale, firstDayOfWeek)];
  while (fixedWeeks && weeks.length < 6) {
    const last = weeks[weeks.length - 1];
    const start = last?.[6]?.add({ days: 1 });
    if (start === undefined) break;
    weeks.push(Array.from({ length: 7 }, (_, index) => start.add({ days: index })));
  }
  return weeks;
}
