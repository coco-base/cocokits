import type {
  CalendarCellState,
  CalendarDay,
  CalendarDayConfig,
  CalendarLabels,
  CalendarView,
  CalendarWeekdayFormat,
  CalendarWeekdayState,
} from '@cocokits/machines/calendar';

export type { DateRange } from '@cocokits/cdk/date';

/** What the calendar shows: the days, the months of a year, or a page of years. */
export type CckCalendarView = CalendarView;

/** How long the weekday names above the days are. */
export type CckCalendarWeekdayFormat = CalendarWeekdayFormat;

/**
 * Why the value of a calendar changed.
 * @cckValue 'select' - The user picked a day, a month or a year, or the second day of a range.
 */
export type CalendarChangeReason = 'select';

/** The day a `dayConfig` function gets. */
export type CckCalendarDay = CalendarDay;

/** What a `dayConfig` function returns for a day. */
export type CckCalendarDayConfig = CalendarDayConfig;

/** The built-in texts of the calendar. A text is a string, or a function that gets the period it names. */
export type CckCalendarLabels = CalendarLabels;

/** The state of one cell: what the cell def template gets as `$implicit`. */
export type CckCalendarCellState = CalendarCellState;

/** The state of one weekday column. */
export type CckCalendarWeekdayState = CalendarWeekdayState;

/**
 * The context of the day cell template (`*cckCalendarCellDef`).
 */
export interface CckCalendarCellContext {
  /**
   * The state of the cell: its date, its text and what is true of it.
   *
   * @cckLet cell
   */
  readonly $implicit: CalendarCellState;
}
