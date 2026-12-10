import { CalendarCell } from './calendar-cell';
import { CalendarCellTrigger } from './calendar-cell-trigger';
import { CalendarGrid } from './calendar-grid';
import { CalendarGridBody } from './calendar-grid-body';
import { CalendarGridHead } from './calendar-grid-head';
import { CalendarHeader } from './calendar-header';
import { CalendarHeadCell } from './calendar-head-cell';
import { CalendarHeading } from './calendar-heading';
import { CalendarNextTrigger } from './calendar-next-trigger';
import { CalendarPrevTrigger } from './calendar-prev-trigger';
import { CalendarRoot } from './calendar-root';
import { CalendarViewTrigger } from './calendar-view-trigger';
import { CalendarViewTriggerIcon } from './calendar-view-trigger-icon';
import { RangeCalendarRoot } from './range-calendar-root';
import type { RangeCalendarRootProps, CalendarRootProps } from './calendar-root.types';
import type {
  CalendarCellProps,
  CalendarCellTriggerProps,
  CalendarGridBodyProps,
  CalendarGridHeadProps,
  CalendarGridProps,
  CalendarHeadCellProps,
  CalendarHeaderProps,
  CalendarHeadingProps,
  CalendarNextTriggerProps,
  CalendarPart,
  CalendarPrevTriggerProps,
  CalendarViewTriggerIconProps,
  CalendarViewTriggerProps,
} from './calendar.types';

/** The parts that both roots take. */
interface CalendarSharedParts {
  readonly Header: CalendarPart<CalendarHeaderProps>;
  readonly PrevTrigger: CalendarPart<CalendarPrevTriggerProps>;
  readonly NextTrigger: CalendarPart<CalendarNextTriggerProps>;
  readonly ViewTrigger: CalendarPart<CalendarViewTriggerProps>;
  readonly ViewTriggerIcon: CalendarPart<CalendarViewTriggerIconProps>;
  readonly Heading: CalendarPart<CalendarHeadingProps>;
  readonly Grid: CalendarPart<CalendarGridProps>;
  readonly GridHead: CalendarPart<CalendarGridHeadProps>;
  readonly GridBody: CalendarPart<CalendarGridBodyProps>;
  readonly HeadCell: CalendarPart<CalendarHeadCellProps>;
  readonly Cell: CalendarPart<CalendarCellProps>;
  readonly CellTrigger: CalendarPart<CalendarCellTriggerProps>;
}

/** The shape of the {@link Calendar} namespace. */
interface CalendarNamespace extends CalendarSharedParts {
  readonly Root: CalendarPart<CalendarRootProps>;
}

/** The shape of the {@link RangeCalendar} namespace. */
interface RangeCalendarNamespace extends CalendarSharedParts {
  readonly Root: CalendarPart<RangeCalendarRootProps>;
}

const parts: CalendarSharedParts = {
  Header: CalendarHeader,
  PrevTrigger: CalendarPrevTrigger,
  NextTrigger: CalendarNextTrigger,
  ViewTrigger: CalendarViewTrigger,
  ViewTriggerIcon: CalendarViewTriggerIcon,
  Heading: CalendarHeading,
  Grid: CalendarGrid,
  GridHead: CalendarGridHead,
  GridBody: CalendarGridBody,
  HeadCell: CalendarHeadCell,
  Cell: CalendarCell,
  CellTrigger: CalendarCellTrigger,
};

/**
 * The Calendar parts as a namespace: `Calendar.Root` and its twelve parts. An inline calendar where the user picks
 * one day.
 */
export const Calendar: CalendarNamespace = { Root: CalendarRoot, ...parts };

/**
 * The Range calendar as a namespace: `RangeCalendar.Root` and the same twelve parts as the Calendar. An inline
 * calendar where the user picks a start and an end day.
 */
export const RangeCalendar: RangeCalendarNamespace = { Root: RangeCalendarRoot, ...parts };
