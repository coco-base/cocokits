import type { CalendarElementProps } from './calendar.types';

// A part whose element the behaviour fixes (a table, a row, a cell) takes no `as` and no `asChild`, so it has no prop
// of its own. It extends the same type twice, because an interface with no member of its own and one supertype is
// an empty interface.

/**
 * The row above the grids that holds the previous, view and next buttons. It renders a `<div>`.
 *
 * Put the buttons inside, in any order, beside your own content.
 *
 * @example
 * <CalendarHeader>
 *   <CalendarPrev />
 *   <CalendarViewTrigger />
 *   <CalendarNext />
 * </CalendarHeader>
 * @cckPart header
 */
export type CalendarHeaderProps = CalendarElementProps;

/**
 * The button that moves to the previous page: a month, a year or 24 years, by the view. It renders a
 * `<button type="button">` with a name from the `labels`, unless you set your own
 * `aria-label`. When it has no content, it shows the icon of the theme.
 *
 * The button keeps its focus and does nothing, with `aria-disabled="true"`, when the previous page is before `min`.
 *
 * @example
 * <CalendarPrev />
 * @cckPart prevTrigger
 */
export type CalendarPrevProps = CalendarElementProps;

/**
 * The button that moves to the next page: a month, a year or 24 years, by the view. It renders a
 * `<button type="button">` with a name from the `labels`, unless you set your own
 * `aria-label`. When it has no content, it shows the icon of the theme.
 *
 * The button keeps its focus and does nothing, with `aria-disabled="true"`, when the next page is after `max`.
 *
 * @example
 * <CalendarNext />
 * @cckPart nextTrigger
 */
export type CalendarNextProps = CalendarElementProps;

/**
 * The button that changes the view. It renders a `<button type="button">`. In the day view it opens the year view;
 * in the month and year views it returns to the day view.
 *
 * Its name is the label function of the period, so the visible text is part of the name. In December 2026 it is
 * `December 2026, choose month and year`, unless you set your own `aria-label`. When it has no content, it holds the
 * heading and its icon.
 *
 * @example
 * <CalendarViewTrigger>
 *   <CalendarHeading />
 *   <CalendarViewTriggerIcon />
 * </CalendarViewTrigger>
 * @cckPart viewTrigger
 */
export type CalendarViewTriggerProps = CalendarElementProps;

/**
 * The icon of the view button. It renders a `<span aria-hidden="true">` that holds an icon drawn with `SvgIcon`:
 * your content, else the icon the theme names in `components.calendar.icons`.
 *
 * A theme icon must be registered, for example with `IconProvider`.
 *
 * @example
 * <CalendarViewTriggerIcon />
 * @cckPart viewTriggerIcon
 */
export type CalendarViewTriggerIconProps = CalendarElementProps;

/**
 * The visible text of what the calendar shows, such as "December 2026". It renders a `<span>`. Its id names the
 * grid when one month is shown.
 *
 * It is not a live region: the calendar renders a hidden live text of its own.
 *
 * @example
 * <CalendarHeading />
 * @cckPart heading
 */
export type CalendarHeadingProps = CalendarElementProps;

/**
 * One grid for each visible month in the day view, and one in the month and year views. It renders a
 * `<table role="grid">` and draws its content once for each grid.
 *
 * With one grid, the heading names it. With several, each grid is named by its month. Your own `aria-label` or
 * `aria-labelledby` wins. With several months the same name goes on every grid; leave it out so each grid is named by
 * its month.
 *
 * A Range calendar sets `aria-multiselectable="true"`. Without content, the grid draws a head and a body.
 *
 * @example
 * <CalendarGrid>
 *   <CalendarGridHead />
 *   <CalendarGridBody />
 * </CalendarGrid>
 * @cckPart grid
 */
export interface CalendarGridProps
  extends Omit<CalendarElementProps, 'as' | 'asChild'>, Omit<CalendarElementProps, 'asChild' | 'as'> {}

/**
 * The weekday names above the days of the day view. It renders a `<thead>` with one row and draws its content once
 * for each weekday. It draws nothing in the month and year views.
 *
 * Without content, it draws a head cell with the weekday text.
 *
 * @example
 * <CalendarGridHead v-slot="weekday">
 *   <CalendarHeadCell>{{ weekday.text }}</CalendarHeadCell>
 * </CalendarGridHead>
 * @cckPart gridHead
 */
export interface CalendarGridHeadProps
  extends Omit<CalendarElementProps, 'as' | 'asChild'>, Omit<CalendarElementProps, 'asChild' | 'as'> {}

/**
 * The rows of days, months or years of one grid. It renders a `<tbody>` with a row for each week, or for each four
 * months or years, and draws its content once for each cell.
 *
 * Without content, it draws a cell that holds its button.
 *
 * @example
 * <CalendarGridBody v-slot="cell">
 *   <CalendarCell>
 *     <CalendarCellTrigger>{{ cell.text }}</CalendarCellTrigger>
 *   </CalendarCell>
 * </CalendarGridBody>
 * @cckPart gridBody
 */
export interface CalendarGridBodyProps
  extends Omit<CalendarElementProps, 'as' | 'asChild'>, Omit<CalendarElementProps, 'asChild' | 'as'> {}

/**
 * The name of one weekday above its column. It renders a `<th scope="col">` whose `abbr` is the long weekday name.
 * Weekend days of the locale get `data-weekend`.
 *
 * Place it inside `CalendarGridHead`, which draws it once for each weekday. Without content, it shows the weekday
 * text by `weekdayFormat`.
 *
 * @example
 * <CalendarHeadCell />
 * @cckPart headCell
 */
export interface CalendarHeadCellProps
  extends Omit<CalendarElementProps, 'as' | 'asChild'>, Omit<CalendarElementProps, 'asChild' | 'as'> {}

/**
 * The cell of one day, month or year. It renders a `<td role="gridcell">` with `aria-selected`. The value is `"true"`
 * on the selected day and on every day of the shown range, and `"false"` on every other day.
 *
 * Place it inside `CalendarGridBody`, which draws it once for each cell. Without content, it holds the cell button.
 * A cell with a description also holds the hidden description that the button points at.
 *
 * @example
 * <CalendarCell>
 *   <CalendarCellTrigger />
 * </CalendarCell>
 * @cckPart cell
 * @cckPart cellDescription
 */
export interface CalendarCellProps
  extends Omit<CalendarElementProps, 'as' | 'asChild'>, Omit<CalendarElementProps, 'asChild' | 'as'> {}

/**
 * The button of one day, month or year. It renders a `<button type="button">` with the full date as its name,
 * unless you set your own `aria-label`. It is the click target and the single tab stop of the calendar.
 *
 * A day that cannot be picked gets `aria-disabled="true"`, never the native `disabled`, so the user can still focus
 * and read it. The facts of the day are `data-*` attributes. Its default slot gets the cell state; without content
 * it shows the day number, the month or the year.
 *
 * @example
 * <CalendarCellTrigger v-slot="cell"><span>{{ cell.text }}</span></CalendarCellTrigger>
 * @cckPart cellTrigger
 */
export type CalendarCellTriggerProps = CalendarElementProps;
