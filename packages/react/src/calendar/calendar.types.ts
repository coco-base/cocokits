import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { DateRange } from '@cocokits/cdk/date';
import type {
  CalendarCellState,
  CalendarChangeReason,
  CalendarDay,
  CalendarDayConfig,
  CalendarLabels,
  CalendarView,
  CalendarWeekdayFormat,
  CalendarWeekdayState,
} from '@cocokits/machines/calendar';
import type { ChangeDetails } from '@cocokits/shared';
import type { RenderProp } from '../internal/render-element';

export type {
  CalendarCellState,
  CalendarDay,
  CalendarDayConfig,
  CalendarLabels,
  CalendarView,
  CalendarWeekdayFormat,
  CalendarWeekdayState,
  DateRange,
};

/** What the change callbacks receive besides the new value: the `reason` and the `event` behind the change. */
export type CalendarChangeDetails = ChangeDetails<CalendarChangeReason>;

/** The state of the Root and of the parts that take `render` that the function form of `render` receives. */
export interface CalendarState {
  /** The view that is shown. */
  readonly view: CalendarView;
  /** Whether the calendar is disabled. */
  readonly disabled: boolean;
  /** Whether the calendar is read-only. */
  readonly readOnly: boolean;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface CalendarRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-selected` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** A Calendar part: a function component with its `displayName`. */
export interface CalendarPart<P> {
  (props: P): ReactElement | null;
  displayName: string;
}

/** The `render` prop of a Calendar part. */
export type CalendarRender = RenderProp<CalendarRenderProps, CalendarState>;

/** Props of the {@link CalendarHeader}. Native `div` props pass through. */
export interface CalendarHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The header content: the previous, view and next buttons, in any order, and your own content. When not set, the
   * header is empty.
   *
   * @example
   * <Calendar.Header>
   *   <Calendar.PrevTrigger />
   *   <Calendar.ViewTrigger />
   *   <Calendar.NextTrigger />
   * </Calendar.Header>
   * @cckSemantic calendar.header.default
   */
  readonly children?: ReactNode | undefined;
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

/** Props of the {@link CalendarPrevTrigger} and the {@link CalendarNextTrigger}. Native button props pass through. */
export interface CalendarPagerProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The content of the button. When not set, the button shows the icon of the theme.
   *
   * @example
   * <Calendar.PrevTrigger>Back</Calendar.PrevTrigger>
   * @cckSemantic calendar.pager.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. The element you give must be a `<button>`.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: CalendarRender | undefined;
}

/** Props of the {@link CalendarPrevTrigger}. */
export type CalendarPrevTriggerProps = CalendarPagerProps;
/** Props of the {@link CalendarNextTrigger}. */
export type CalendarNextTriggerProps = CalendarPagerProps;

/** Props of the {@link CalendarViewTrigger}. Native button props pass through. */
export interface CalendarViewTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The content of the button. When not set, the button shows the heading and its icon.
   *
   * @example
   * <Calendar.ViewTrigger>
   *   <Calendar.Heading />
   * </Calendar.ViewTrigger>
   * @cckSemantic calendar.viewTrigger.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. The element you give must be a `<button>`.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: CalendarRender | undefined;
}

/** Props of the {@link CalendarHeading}. Native `span` props pass through. */
export interface CalendarHeadingProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The visible text. When not set, the heading shows what the calendar shows, such as "December 2026".
   *
   * @example
   * <Calendar.Heading />
   * @cckSemantic calendar.heading.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: CalendarRender | undefined;
}

/** Props of the {@link CalendarViewTriggerIcon}. Native `span` props pass through. */
export interface CalendarViewTriggerIconProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The icon. When not set, the span draws the icon of the theme.
   *
   * @example
   * <Calendar.ViewTriggerIcon>v</Calendar.ViewTriggerIcon>
   * @cckSemantic calendar.viewTriggerIcon.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: CalendarRender | undefined;
}

/** Props of the {@link CalendarGrid}. Native `table` props pass through. */
export interface CalendarGridProps extends Omit<ComponentPropsWithRef<'table'>, 'color'> {
  /**
   * The content of one grid, drawn once for each visible month. When not set, the grid draws a head and a body.
   *
   * @example
   * <Calendar.Grid>
   *   <Calendar.GridHead />
   *   <Calendar.GridBody />
   * </Calendar.Grid>
   * @cckSemantic calendar.grid.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link CalendarGridHead}. Native `thead` props pass through. */
export interface CalendarGridHeadProps extends Omit<ComponentPropsWithRef<'thead'>, 'color' | 'children'> {
  /**
   * What to draw for each weekday: markup, or a function of the weekday. When not set, the head draws a head cell
   * with the weekday text. The head draws nothing in the month and year views.
   *
   * @example
   * <Calendar.GridHead>{(weekday) => <Calendar.HeadCell>{weekday.label}</Calendar.HeadCell>}</Calendar.GridHead>
   * @param weekday - The weekday: its text by `weekdayFormat`, its long name and whether it is a weekend day.
   * @cckSemantic calendar.gridHead.default
   */
  readonly children?: ReactNode | ((weekday: CalendarWeekdayState) => ReactNode) | undefined;
}

/** Props of the {@link CalendarGridBody}. Native `tbody` props pass through. */
export interface CalendarGridBodyProps extends Omit<ComponentPropsWithRef<'tbody'>, 'color' | 'children'> {
  /**
   * What to draw for each cell: markup, or a function of the cell state. When not set, the body draws a cell that
   * holds its button.
   *
   * @example
   * <Calendar.GridBody>
   *   {(cell) => (
   *     <Calendar.Cell>
   *       <Calendar.CellTrigger>{cell.text}</Calendar.CellTrigger>
   *     </Calendar.Cell>
   *   )}
   * </Calendar.GridBody>
   * @param cell - The state of the day, month or year: its date, text, name and the facts shown as `data-*`.
   * @cckSemantic calendar.gridBody.default
   */
  readonly children?: ReactNode | ((cell: CalendarCellState) => ReactNode) | undefined;
}

/** Props of the {@link CalendarHeadCell}. Native `th` props pass through. */
export interface CalendarHeadCellProps extends Omit<ComponentPropsWithRef<'th'>, 'color'> {
  /**
   * The text of the weekday. When not set, the cell shows the weekday by `weekdayFormat`.
   *
   * @example
   * <Calendar.HeadCell>M</Calendar.HeadCell>
   * @cckSemantic calendar.headCell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link CalendarCell}. Native `td` props pass through. */
export interface CalendarCellProps extends Omit<ComponentPropsWithRef<'td'>, 'color'> {
  /**
   * The content of the cell. When not set, the cell holds its button. A cell that has a description also renders
   * the hidden description after the content.
   *
   * @example
   * <Calendar.Cell>
   *   <Calendar.CellTrigger />
   * </Calendar.Cell>
   * @cckSemantic calendar.cell.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link CalendarCellTrigger}. Native button props pass through. */
export interface CalendarCellTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'children'> {
  /**
   * The content of the button: markup, or a function of the cell state. When not set, the button shows the day
   * number, the month or the year.
   *
   * @example
   * <Calendar.CellTrigger>{(cell) => <span>{cell.text}</span>}</Calendar.CellTrigger>
   * @param cell - The state of the day, month or year: its date, text, name and the facts shown as `data-*`.
   * @cckSemantic calendar.cellTrigger.default
   */
  readonly children?: ReactNode | ((cell: CalendarCellState) => ReactNode) | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the cell. The element you give must be a `<button>`.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<CalendarRenderProps, CalendarCellState> | undefined;
}
