import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';
import type { DateRange, DayOfWeek } from '@cocokits/cdk/date';
import type { CalendarChangeDetails, CalendarDay, CalendarDayConfig, CalendarLabels } from './calendar.types';
import type { CalendarView, CalendarWeekdayFormat } from '@cocokits/machines/calendar';
import type { CalendarRender } from './calendar.types';

/** A day as a `Date`, or as an ISO 8601 string such as `'2026-12-06'`. */
export type CalendarDateInput = Date | string;

/** The element that `ref` reaches, with the method of the calendar: `focus()`. */
export interface CalendarElement extends HTMLDivElement {
  /**
   * Moves the focus to the cell with the focus stop in the shown view, such as the focused day. It does nothing in a
   * disabled calendar.
   *
   * @example
   * ref.current?.focus();
   * @cckSemantic *.focus
   */
  focus(options?: FocusOptions): void;
}

/**
 * The props that the Calendar and the Range calendar share. Native `div` props pass through. Name the calendar with
 * `aria-label` or `aria-labelledby` when the page has more than one.
 */
export interface CalendarRootBaseProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'defaultValue' | 'ref'> {
  /**
   * The ref of the calendar. It reaches the root element, with the method `focus()` added. When not set, the calendar
   * gives its element to nobody.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<CalendarElement> | undefined;
  /**
   * The parts of the calendar. When not set, the root draws the default layout: the header with its three
   * buttons and the grids.
   *
   * @example
   * <Calendar.Root aria-label="Appointment date" defaultValue={new Date(2026, 11, 6)}>
   *   <Calendar.Header>
   *     <Calendar.PrevTrigger />
   *     <Calendar.ViewTrigger />
   *     <Calendar.NextTrigger />
   *   </Calendar.Header>
   *   <Calendar.Grid />
   * </Calendar.Root>
   * @cckSemantic calendar.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The day that has the focus stop. Setting it makes the focused date controlled. Use it with
   * `onFocusedValueChange` to follow the visible month.
   *
   * When not set, the calendar keeps its own. It follows the value, else `defaultFocusedValue`, else today, until the
   * user moves it.
   *
   * @cckSemantic calendar.focusedDate
   */
  readonly focusedValue?: Date | undefined;
  /**
   * The start date of a calendar that you do not control with `focusedValue`. It takes a `Date` or an ISO 8601
   * string. It applies while there is no value, until the user moves the focused date.
   *
   * When not set, the calendar starts on the value, else on today.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultFocusedValue?: CalendarDateInput | undefined;
  /**
   * Called after the user moves the focused date with a key, a click or a page button. It receives the new date and
   * a details object. It is never called when you change `focusedValue` yourself.
   *
   * @example
   * <Calendar.Root onFocusedValueChange={(date) => loadEvents(date)} />
   * @cckSemantic calendar.focusedDateChange
   */
  readonly onFocusedValueChange?: ((value: Date, details: CalendarChangeDetails) => void) | undefined;
  /**
   * The view that is shown. Setting it makes the view controlled.
   *
   * When not set, the calendar keeps its own view, which starts as `defaultView`.
   *
   * @cckSemantic calendar.view
   */
  readonly view?: CalendarView | undefined;
  /**
   * The start view of a calendar that you do not control with `view`.
   *
   * @defaultValue 'day'
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultView?: CalendarView | undefined;
  /**
   * Called after the user changes the view with the view button or by picking a year or a month. It is never called
   * when you change `view` yourself.
   *
   * @example
   * <Calendar.Root onViewChange={(view) => setView(view)} />
   * @cckSemantic calendar.viewChange
   */
  readonly onViewChange?: ((view: CalendarView, details: CalendarChangeDetails) => void) | undefined;
  /**
   * The first day that can be picked, as a `Date` or an ISO 8601 string. A day before it is disabled, and so is the
   * previous button when the previous page is before it.
   *
   * When not set, there is no first day. `null` means there is no first day.
   *
   * @cckSemantic calendar.min
   */
  readonly min?: CalendarDateInput | null | undefined;
  /**
   * The last day that can be picked, as a `Date` or an ISO 8601 string. A day after it is disabled, and so is the
   * next button when the next page is after it.
   *
   * When not set, there is no last day. `null` means there is no last day.
   *
   * @cckSemantic calendar.max
   */
  readonly max?: CalendarDateInput | null | undefined;
  /**
   * Returns `true` for a day that cannot be selected. The day stays in the focus order so the user can read it. The
   * function runs for each drawn day on every render and must be pure.
   *
   * When not set, no day is blocked by a function.
   *
   * @example
   * <Calendar.Root isDateUnavailable={(date) => date.getDay() === 0 || date.getDay() === 6} />
   * @param date - The day to check, at local midnight.
   * @returns `true` when the day cannot be selected.
   * @cckSemantic calendar.blocking
   */
  readonly isDateUnavailable?: ((date: Date) => boolean) | undefined;
  /**
   * Tone, unavailable and description of a day. The function runs for each drawn day on every render and must be
   * pure. When not set, the nearest `CalendarConfigProvider`, then the app-wide `calendar` config applies.
   *
   * @remarks It gets the day and returns its config, or `undefined` for none.
   * @example
   * <Calendar.Root dayConfig={(day) => (day.iso === '2026-12-25' ? { description: 'Holiday' } : undefined)} />
   * @param day - The day: its date, its ISO text, its weekday and whether it is a weekend day.
   * @returns The config of the day, or `undefined` for none.
   * @cckSemantic calendar.dayConfig
   */
  readonly dayConfig?: ((day: CalendarDay) => CalendarDayConfig | undefined) | undefined;
  /**
   * The texts of the calendar, such as the names of the buttons. Each key replaces one text; the others keep the
   * level below. When not set, the nearest `CalendarConfigProvider`, then the app-wide `calendar` config, then the
   * English texts apply.
   *
   * @example
   * <Calendar.Root labels={{ previousMonth: 'Vorheriger Monat', nextMonth: 'Naechster Monat' }} />
   * @cckSemantic calendar.labels
   */
  readonly labels?: { readonly [Key in keyof CalendarLabels]?: CalendarLabels[Key] | undefined } | undefined;
  /**
   * The first day of the week, 0 (Sunday) to 6 (Saturday). When not set, the nearest `CalendarConfigProvider`, then
   * the app-wide `calendar` config, then the locale applies.
   *
   * @cckSemantic calendar.firstDayOfWeek
   */
  readonly firstDayOfWeek?: DayOfWeek | undefined;
  /**
   * The length of the weekday names. When not set, the nearest `CalendarConfigProvider`, then the app-wide
   * `calendar` config applies.
   *
   * @defaultValue 'narrow'
   * @cckSemantic calendar.weekdayFormat
   */
  readonly weekdayFormat?: CalendarWeekdayFormat | undefined;
  /**
   * Whether every month shows six weeks. When not set, the nearest `CalendarConfigProvider`, then the app-wide
   * `calendar` config applies. With `false`, a month shows only the weeks it needs.
   *
   * @defaultValue false
   * @cckSemantic calendar.fixedWeeks
   */
  readonly fixedWeeks?: boolean | undefined;
  /**
   * The locale of the names, the digits, the calendar, the week start and the weekend, such as `'de-DE'`. When not
   * set, the app-wide `locale`, then `'en-US'` applies.
   *
   * @remarks
   * `'fa-IR'` shows the Persian calendar. The value stays a `Date`.
   *
   * @cckSemantic calendar.locale
   */
  readonly locale?: string | undefined;
  /**
   * How many months the day view shows side by side. It is a whole number, 1 or more; a smaller number counts as 1.
   *
   * @defaultValue 1
   * @cckSemantic calendar.numberOfMonths
   */
  readonly numberOfMonths?: number | undefined;
  /**
   * Whether the previous and next buttons move by `numberOfMonths` instead of one month.
   *
   * @defaultValue false
   * @cckSemantic calendar.pagedNavigation
   */
  readonly pagedNavigation?: boolean | undefined;
  /**
   * Whether the calendar is disabled. The user cannot focus or pick a day, and the buttons do nothing.
   *
   * @defaultValue false
   * @cckSemantic calendar.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the calendar is read-only. The user can move around and page, but cannot pick a day.
   *
   * @defaultValue false
   * @cckSemantic calendar.readonly
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the focus moves to the day with the focus stop after the first render. It works at mount only: a later
   * change does nothing.
   *
   * @defaultValue false
   * @cckSemantic calendar.focusOnMount
   */
  readonly autoFocus?: boolean | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: CalendarRender | undefined;
}

/** Props of the {@link CalendarRoot}: one day. */
export interface CalendarRootProps extends CalendarRootBaseProps {
  /**
   * The selected day. Setting it makes the calendar controlled. `null` means no day is selected.
   *
   * When not set, the calendar keeps its own value, which starts as `defaultValue`.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the old day stays selected.
   *
   * @cckSemantic calendar.value
   * @cckDefaultDiffers The prop is unset when not given; the start value is `defaultValue`.
   */
  readonly value?: Date | null | undefined;
  /**
   * The start value of a calendar that you do not control with `value`. It takes a `Date` or an ISO 8601 string.
   *
   * When not set, no day is selected. `null` starts with no day selected.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: CalendarDateInput | null | undefined;
  /**
   * Called after the user selects a day. It receives a `Date` that keeps the time of the old value, and a details
   * object. It is never called when you change `value` yourself, and not when the user picks the selected day again.
   *
   * @example
   * const [date, setDate] = useState<Date | null>(null);
   * <Calendar.Root value={date} onValueChange={(next) => setDate(next)} />
   * @cckSemantic calendar.valueChange
   */
  readonly onValueChange?: ((value: Date, details: CalendarChangeDetails) => void) | undefined;
  /**
   * The smallest view, and the view where a pick sets the value: `'day'`, `'month'` or `'year'`. With `'month'` or
   * `'year'` the user picks a whole month or year.
   *
   * @remarks
   * The value is the first day of that month or year, with the time of the old value.
   * The view that is shown is never smaller than `minView`: a `view` that is smaller is shown as `minView` and is
   * not changed. With `'year'` the view button does nothing and has `aria-disabled="true"`. The Range calendar has
   * no `minView`.
   *
   * @defaultValue 'day'
   * @example
   * <Calendar.Root aria-label="Report month" minView="month" onValueChange={(month) => setMonth(month)} />
   * @cckSemantic calendar.minView
   * @cckParity One value event reports a month or year pick; there are no separate month and year events.
   */
  readonly minView?: CalendarView | undefined;
}

/** Props of the {@link RangeCalendarRoot}: a start and an end day. */
export interface RangeCalendarRootProps extends CalendarRootBaseProps {
  /**
   * The selected range. Setting it makes the calendar controlled. `null` means no range is selected.
   *
   * When not set, the calendar keeps its own value, which starts as `defaultValue`.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the old range stays selected.
   *
   * @cckSemantic calendar.value
   * @cckDefaultDiffers The prop is unset when not given; the start value is `defaultValue`.
   */
  readonly value?: DateRange | null | undefined;
  /**
   * The start value of a calendar that you do not control with `value`. Both days take a `Date` or an ISO 8601
   * string.
   *
   * When not set, no range is selected. `null` starts with no day selected.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: DateRange<CalendarDateInput> | null | undefined;
  /**
   * Called once after the user picks the second day. It receives `{ start, end }` in order, and a details object.
   * It is never called when you change `value` yourself, and not for the first pick.
   *
   * @example
   * const [range, setRange] = useState<DateRange | null>(null);
   * <RangeCalendar.Root value={range} onValueChange={(next) => setRange(next)} />
   * @cckSemantic calendar.valueChange
   */
  readonly onValueChange?: ((value: DateRange, details: CalendarChangeDetails) => void) | undefined;
  /**
   * Whether a range may hold an unavailable day. By default, the days beyond the first unavailable day on each side
   * of the first pick are disabled.
   *
   * @defaultValue false
   * @cckSemantic calendar.allowNonContiguousRanges
   */
  readonly allowNonContiguousRanges?: boolean | undefined;
}
