import { CckCalendar } from './calendar';
import { CckCalendarCellDef } from './calendar-cell-def';
import { CckCalendarCellTrigger } from './calendar-cell-trigger';
import { CckCalendarHeader } from './calendar-header';
import { CckCalendarHeading } from './calendar-heading';
import { CckCalendarNextTrigger, CckCalendarPrevTrigger } from './calendar-pager';
import { CckCalendarViewTrigger } from './calendar-view-trigger';
import { CckCalendarViewTriggerIcon } from './calendar-view-trigger-icon';
import { CckRangeCalendar } from './range-calendar';

export { CckCalendar } from './calendar';
export { CckRangeCalendar } from './range-calendar';
export { CckCalendarBase } from './calendar-base';
export { CckCalendarCellDef } from './calendar-cell-def';
export { CckCalendarCellTrigger } from './calendar-cell-trigger';
export { CckCalendarHeader } from './calendar-header';
export { CckCalendarHeading } from './calendar-heading';
export { CckCalendarNextTrigger, CckCalendarPrevTrigger } from './calendar-pager';
export { CckCalendarViewTrigger } from './calendar-view-trigger';
export { CckCalendarViewTriggerIcon } from './calendar-view-trigger-icon';
export { CCK_CALENDAR_CONFIG, injectCalendarConfig, provideCckCalendarConfig } from './calendar-config';
export type { CckCalendarConfig } from './calendar-config';
export { CCK_CALENDAR_HOST, provideCckCalendarHost } from './calendar-host';
export type { CckCalendarHost } from './calendar-host';
export type {
  CalendarChangeReason,
  CckCalendarCellContext,
  CckCalendarCellState,
  CckCalendarDay,
  CckCalendarDayConfig,
  CckCalendarLabels,
  CckCalendarView,
  CckCalendarWeekdayFormat,
  CckCalendarWeekdayState,
  DateRange,
} from './calendar-types';

/**
 * Everything you need to write a calendar in a template, with its replacement points. Add it to the `imports` of your
 * component.
 * @example
 * imports: [CckCalendarImports]
 */
export const CckCalendarImports = [
  CckCalendar,
  CckRangeCalendar,
  CckCalendarCellDef,
  CckCalendarCellTrigger,
  CckCalendarHeader,
  CckCalendarPrevTrigger,
  CckCalendarNextTrigger,
  CckCalendarViewTrigger,
  CckCalendarHeading,
  CckCalendarViewTriggerIcon,
] as const;
