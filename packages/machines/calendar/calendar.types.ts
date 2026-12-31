import type { DateRange, DayOfWeek } from '@cocokits/cdk/date';
import type { ItemConfig } from '@cocokits/shared';

/**
 * What the calendar shows.
 *
 * @cckValue day - The days of one or more months.
 * @cckValue month - The twelve months of one year.
 * @cckValue year - A page of 24 years.
 */
export type CalendarView = 'day' | 'month' | 'year';

/**
 * How many days the user picks.
 *
 * @cckValue single - One day (the Calendar).
 * @cckValue range - A start and an end day (the Range calendar).
 */
export type CalendarSelection = 'single' | 'range';

/**
 * How long the weekday names above the days are.
 *
 * @cckValue narrow - One letter, such as `M`.
 * @cckValue short - A short name, such as `Mon`.
 */
export type CalendarWeekdayFormat = 'narrow' | 'short';

/** The value of the calendar: a day, a range of days, or nothing. Days are native `Date`; the time is kept. */
export type CalendarValue = Date | DateRange | null;

/** Why a value, focused date or view changed. Only a user change is reported. */
export type CalendarChangeReason = 'select';

/** The day a `dayConfig` function gets. */
export interface CalendarDay {
  /** The day, at local midnight. */
  readonly date: Date;
  /** The Gregorian `YYYY-MM-DD` of the day. */
  readonly iso: string;
  /** The day of the week, 0 (Sunday) to 6 (Saturday). */
  readonly weekday: DayOfWeek;
  /** Whether the day is a weekend day of the locale. */
  readonly weekend: boolean;
}

/** What a `dayConfig` function returns for a day. */
export interface CalendarDayConfig extends ItemConfig {
  /** The day cannot be selected, and keeps its focus stop. */
  readonly unavailable?: boolean | undefined;
}

/** The built-in texts of the calendar. A text is a string, or a function that gets the period it names. */
export interface CalendarLabels {
  /** Name of the previous button in the day view. */
  readonly previousMonth: string;
  /** Name of the next button in the day view. */
  readonly nextMonth: string;
  /** Name of the previous button in the month view. */
  readonly previousYear: string;
  /** Name of the next button in the month view. */
  readonly nextYear: string;
  /** Name of the previous button in the year view. */
  readonly previousYears: string;
  /** Name of the next button in the year view. */
  readonly nextYears: string;
  /** Description of the first day of a range. */
  readonly startDate: string;
  /** Description of the last day of a range. */
  readonly endDate: string;
  /** Name of the view trigger in the day view; `period` is the heading text. It returns the text that is read out. */
  readonly chooseMonthAndYear: (period: string) => string;
  /**
   * Name of the view trigger in the month and year views; `period` is the heading text. It returns the text that is read
   * out.
   */
  readonly chooseDate: (period: string) => string;
  /**
   * The heading of several months or of a page of years; `start` and `end` are the first and last period. It returns the
   * text that is shown.
   */
  readonly periodRange: (start: string, end: string) => string;
}

/** The config keys of the calendar. Each is also an instance value, a per-component provider key and an app-wide key. */
export interface CalendarConfig {
  /** The first day of the week, 0 (Sunday) to 6 (Saturday). When not set, the locale decides. */
  readonly firstDayOfWeek?: DayOfWeek | undefined;
  /** The length of the weekday names. @defaultValue 'narrow' */
  readonly weekdayFormat?: CalendarWeekdayFormat | undefined;
  /** Draw six weeks for every month. With `false`, a month shows only the weeks it needs. @defaultValue false */
  readonly fixedWeeks?: boolean | undefined;
  /** The texts of the calendar, merged key by key. When not set, the English texts apply. */
  readonly labels?: { readonly [Key in keyof CalendarLabels]?: CalendarLabels[Key] | undefined } | undefined;
  /**
   * Tone, unavailable and description of a day. When not set, no day has a config. It gets the day and returns its
   * config, or `undefined` for none.
   *
   * @remarks It can run more than once for one day in one render: for the drawn cell, the unavailable check and the
   * range limits. So it must be pure and fast.
   */
  readonly dayConfig?: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
}

/** Inputs of `getCalendarProps` and `transitionCalendar`. */
export interface CalendarState extends CalendarConfig {
  /** The SSR-stable id of the calendar, from the adapter. */
  readonly id: string;
  /** One day or a range. */
  readonly selection: CalendarSelection;
  /** The resolved locale. It decides the display calendar, digits, names, week start and weekend. */
  readonly locale: string;
  /** The value: a day, a range or `null`. */
  readonly value?: CalendarValue | undefined;
  /** The focused date: the day with the focus stop. The adapter resolves it with `getInitialFocusedDate`. */
  readonly focusedDate: Date;
  /** Any day of the first visible month. Derived from the focused date when left out or when it does not hold it. */
  readonly visibleStart?: Date | undefined;
  /** @defaultValue 'day' */
  readonly view?: CalendarView | undefined;
  /**
   * The smallest view: the view where a pick sets the value. `month` and `year` pick the first day of the period.
   * The shown view is never smaller. Single selection only. @defaultValue 'day'
   */
  readonly minView?: CalendarView | undefined;
  /** The first day that can be picked. */
  readonly min?: Date | null | undefined;
  /** The last day that can be picked. */
  readonly max?: Date | null | undefined;
  /** Returns `true` for a day that cannot be selected. */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /** How many months the day view shows side by side. @defaultValue 1 */
  readonly numberOfMonths?: number | undefined;
  /** Previous and next move by `numberOfMonths` instead of one month. @defaultValue false */
  readonly pagedNavigation?: boolean | undefined;
  /** A range may hold unavailable days. @defaultValue false */
  readonly allowNonContiguousRanges?: boolean | undefined;
  /** Takes focus and action away. @defaultValue false */
  readonly disabled?: boolean | undefined;
  /** Takes only the selection away. @defaultValue false */
  readonly readonly?: boolean | undefined;
  /** Today. The adapter passes it after mount only, so a server in another time zone marks no wrong day. */
  readonly today?: Date | undefined;
  /** The first pick of a range that waits for its second pick. */
  readonly anchor?: Date | null | undefined;
  /** The day under the pointer or the focus while an anchor is set. */
  readonly preview?: Date | null | undefined;
}

/** The state of one cell: a day in the day view, a month in the month view, a year in the year view. */
export interface CalendarCellState {
  /** The day, or the first day of the month or year, at local midnight. */
  readonly date: Date;
  /** The view the cell belongs to. */
  readonly view: CalendarView;
  /** The visible text: the day number, the month or the year, in the digits of the locale. */
  readonly text: string;
  /**
   * The accessible name: "Saturday, December 5, 2026", "Dec 2026", "2026". A month or year name holds the visible
   * text, whatever the position of the text in the name.
   */
  readonly label: string;
  /** The day is the value or inside the range; a month or year that holds it. */
  readonly selected: boolean;
  /** The first day of the shown range. */
  readonly rangeStart: boolean;
  /** The last day of the shown range. */
  readonly rangeEnd: boolean;
  /** The cell holds today. */
  readonly today: boolean;
  /** A weekend day of the locale. */
  readonly weekend: boolean;
  /** A day of the neighboring month. */
  readonly outsideMonth: boolean;
  /** Blocked by the function or the day config. */
  readonly unavailable: boolean;
  /** Outside `min` / `max`, an outside day, blocked for a range, or the calendar is disabled. */
  readonly disabled: boolean;
  /** The tone of the day config. The base never renders it. */
  readonly tone?: string | undefined;
  /** The description of the day config. */
  readonly description?: string | undefined;
}

/** The state of one weekday column. */
export interface CalendarWeekdayState {
  /** The text by `weekdayFormat`. */
  readonly text: string;
  /** The long weekday name. */
  readonly label: string;
  /** A weekend day of the locale. */
  readonly weekend: boolean;
}

/** One grid: a month of the day view, or the months of a year, or the years of a page. */
export interface CalendarGridState {
  /** The grid id. */
  readonly id: string;
  /** The month name; the grid name when several are shown. */
  readonly label: string;
  /** The rows of cells. */
  readonly weeks: readonly (readonly CalendarCellState[])[];
}

/** What is drawn, computed from the state. */
export interface CalendarLayout {
  /** The shown view. */
  readonly view: CalendarView;
  /** The visible heading text. */
  readonly heading: string;
  /** The id of the heading element. */
  readonly headingId: string;
  /** The weekday columns of the day view; empty in the others. */
  readonly weekdays: readonly CalendarWeekdayState[];
  /** The grids. */
  readonly grids: readonly CalendarGridState[];
  /** The previous button cannot move: the previous page is before `min`. */
  readonly prevDisabled: boolean;
  /** The next button cannot move: the next page is after `max`. */
  readonly nextDisabled: boolean;
}

/** The events the handlers send. */
export type CalendarEvent =
  | { readonly type: 'CELL.CLICK'; readonly date: Date; readonly event: Event }
  | { readonly type: 'CELL.PREVIEW'; readonly date: Date }
  | { readonly type: 'CELL.KEY'; readonly key: string; readonly shiftKey: boolean; readonly event: Event }
  | { readonly type: 'PREV.CLICK'; readonly event: Event }
  | { readonly type: 'NEXT.CLICK'; readonly event: Event }
  | { readonly type: 'VIEW.CLICK'; readonly event: Event }
  | { readonly type: 'ROOT.ESCAPE'; readonly event: Event };

/** What the adapter does after an event. A missing key means nothing changes. */
export interface CalendarTransition {
  /** Report this value (reason `'select'`). A range is `{ start, end }`. */
  readonly value?: Date | DateRange;
  /** The new focused date; report it. */
  readonly focusedDate?: Date;
  /** The new first visible month; store it. */
  readonly visibleStart?: Date;
  /** The new view; report it. */
  readonly view?: CalendarView;
  /** The new anchor (`null` drops it); store it. */
  readonly anchor?: Date | null;
  /** The new preview day; store it. */
  readonly preview?: Date | null;
}

/** One handled key of the keymap. */
export interface CalendarKeyBinding {
  /** The keys. */
  readonly keys: readonly string[];
  /** The views the keys apply to. */
  readonly views: readonly CalendarView[];
  /** Whether Shift must be held. Without it Shift must not be held. */
  readonly shift?: boolean;
  /** The part that handles the key: a cell trigger or the root. */
  readonly part: 'cellTrigger' | 'root';
  /** The `key` text of the matching row of the meta keyboard table. */
  readonly row: string;
  /** The `context` text of the matching row of the meta keyboard table. */
  readonly context: string;
}
