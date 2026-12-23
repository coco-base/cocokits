import type {
  CalendarCellState,
  CalendarGridState,
  CalendarLayout,
  CalendarView,
  CalendarWeekdayState,
} from './calendar.types';

/** Props shared by every part. */
export interface CalendarPartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** Props of the root. */
export interface CalendarRootProps extends CalendarPartProps {
  /** Always `'group'`: the author names it with `aria-label` or `aria-labelledby`. */
  readonly role: 'group';
  /** The shown view. */
  readonly 'data-view': CalendarView;
  /** Present while the calendar is disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present while the calendar is read-only. */
  readonly 'data-readonly'?: '' | undefined;
  /** Present while the selection is a range. */
  readonly 'data-range'?: '' | undefined;
  /** Drops the anchor of a range on Escape and consumes the key. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

/** Props of the previous and next buttons. */
export interface CalendarPagerProps extends CalendarPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** The name, by view. */
  readonly 'aria-label': string;
  /** `'true'` when the page is outside `min` / `max`: the button keeps focus and does nothing. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** Native `disabled`, while the calendar is disabled. */
  readonly disabled?: true | undefined;
  /** Present when the page is outside the bounds or the calendar is disabled. */
  readonly 'data-disabled'?: '' | undefined;
  /** Sends the page event. */
  readonly onClick: (event: Event) => void;
}

/** Props of the view trigger. */
export interface CalendarViewTriggerProps extends CalendarPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** The label function of the period: "December 2026, choose month and year"; the heading text when `minView` is `year`. */
  readonly 'aria-label': string;
  /** `'true'` when `minView` is `year`: the button keeps focus and does nothing. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** Native `disabled`, while the calendar is disabled. */
  readonly disabled?: true | undefined;
  /** Present while the calendar is disabled, or while `minView` is `year`. */
  readonly 'data-disabled'?: '' | undefined;
  /** Sends `VIEW.CLICK`. */
  readonly onClick: (event: Event) => void;
}

/** Props of the heading and the view trigger icon. */
export interface CalendarHeadingProps extends CalendarPartProps {
  /** The heading id, which names the single grid. Only on the heading. */
  readonly id?: string | undefined;
  /** `'true'` on the icon. */
  readonly 'aria-hidden'?: 'true' | undefined;
}

/** Props of the live text. */
export interface CalendarAnnouncementProps extends CalendarPartProps {
  /** Always `'polite'`. */
  readonly 'aria-live': 'polite';
  /** Always `'true'`. */
  readonly 'aria-atomic': 'true';
  /** The style that hides the text from sight. */
  readonly style: string;
  /** The heading text. */
  readonly text: string;
}

/** Props of a grid. */
export interface CalendarGridProps extends CalendarPartProps {
  /** The grid id. */
  readonly id: string;
  /** Always `'grid'`. */
  readonly role: 'grid';
  /** The heading id, when one grid is shown. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The month, when several grids are shown. */
  readonly 'aria-label'?: string | undefined;
  /** `'true'` on a range calendar. */
  readonly 'aria-multiselectable'?: 'true' | undefined;
  /** `'true'` while read-only. */
  readonly 'aria-readonly'?: 'true' | undefined;
  /** `'true'` while disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** The shown view. */
  readonly 'data-view': CalendarView;
}

/** Props of a head cell. */
export interface CalendarHeadCellProps extends CalendarPartProps {
  /** Always `'col'`. */
  readonly scope: 'col';
  /** The long weekday name. */
  readonly abbr: string;
  /** Present on a weekend day of the locale. */
  readonly 'data-weekend'?: '' | undefined;
}

/** Props of a cell. */
export interface CalendarCellProps extends CalendarPartProps {
  /** Always `'gridcell'`. */
  readonly role: 'gridcell';
  /** `'true'` on the selected and in-range cells, `'false'` on the others, in every state. */
  readonly 'aria-selected': 'true' | 'false';
}

/** Props of the button of a cell. */
export interface CalendarCellTriggerProps extends CalendarPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** `0` on the single tab stop, `-1` elsewhere. */
  readonly tabIndex: 0 | -1;
  /** The full name of the date. */
  readonly 'aria-label': string;
  /** `'date'` on today, after mount. */
  readonly 'aria-current'?: 'date' | undefined;
  /** `'true'` when disabled or unavailable; never native `disabled`. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** The id of the description, when the cell has one. */
  readonly 'aria-describedby'?: string | undefined;
  /** The Gregorian `YYYY-MM-DD` of the day, or of the first day of the month or year. */
  readonly 'data-value': string;
  /** Present on the selected day or period. */
  readonly 'data-selected'?: '' | undefined;
  /** Present on the first day of the shown range. */
  readonly 'data-range-start'?: '' | undefined;
  /** Present on the last day of the shown range. */
  readonly 'data-range-end'?: '' | undefined;
  /** Present on today, after mount. */
  readonly 'data-today'?: '' | undefined;
  /** Present on a weekend day. */
  readonly 'data-weekend'?: '' | undefined;
  /** Present on a day of the neighbouring month. */
  readonly 'data-outside-month'?: '' | undefined;
  /** Present on a blocked day. */
  readonly 'data-unavailable'?: '' | undefined;
  /** Present on a day that cannot be picked. */
  readonly 'data-disabled'?: '' | undefined;
  /** Sends `CELL.CLICK`. */
  readonly onClick: (event: Event) => void;
  /** Sends `CELL.KEY` for a key of the keymap and consumes it. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /** Sends `CELL.PREVIEW` (the pointer is over the day). */
  readonly onPointerEnter: () => void;
  /** Sends `CELL.PREVIEW` (the day has focus). */
  readonly onFocus: () => void;
}

/** Props of the hidden description of a cell. */
export interface CalendarCellDescriptionProps extends CalendarPartProps {
  /** The id the cell trigger points at. */
  readonly id: string;
  /** Always `true`. */
  readonly hidden: true;
  /** The text: the day description, "Start date" or "End date". */
  readonly text: string;
}

/** What `getCalendarProps` returns. */
export interface CalendarParts {
  /** What is drawn. */
  readonly layout: CalendarLayout;
  /** The root props. */
  readonly root: CalendarRootProps;
  /** The header props. */
  readonly header: CalendarPartProps;
  /** The previous button props. */
  readonly prevTrigger: CalendarPagerProps;
  /** The next button props. */
  readonly nextTrigger: CalendarPagerProps;
  /** The view trigger props. */
  readonly viewTrigger: CalendarViewTriggerProps;
  /** The view trigger icon props. */
  readonly viewTriggerIcon: CalendarHeadingProps;
  /** The heading props. */
  readonly heading: CalendarHeadingProps;
  /** The live text props. */
  readonly announcement: CalendarAnnouncementProps;
  /** The props of one grid. */
  readonly grid: (grid: CalendarGridState) => CalendarGridProps;
  /** The grid head props. */
  readonly gridHead: CalendarPartProps;
  /** The grid body props. */
  readonly gridBody: CalendarPartProps;
  /** The grid row props. */
  readonly gridRow: CalendarPartProps;
  /** The props of one head cell. */
  readonly headCell: (weekday: CalendarWeekdayState) => CalendarHeadCellProps;
  /** The props of one cell. */
  readonly cell: (cell: CalendarCellState) => CalendarCellProps;
  /** The props of one cell trigger. */
  readonly cellTrigger: (cell: CalendarCellState) => CalendarCellTriggerProps;
  /** The props of the description of one cell; `undefined` when the cell has none. */
  readonly cellDescription: (cell: CalendarCellState) => CalendarCellDescriptionProps | undefined;
}
