import { Calendar as BaseCalendar, RangeCalendar as BaseRangeCalendar } from '@cocokits/react/calendar';
import { CalendarCellTrigger } from './calendar-cell-trigger';

/** The cocokits {@link Calendar} parts: the themed `CellTrigger` and the base parts. */
type CalendarNamespace = Omit<typeof BaseCalendar, 'CellTrigger'> & {
  readonly CellTrigger: typeof CalendarCellTrigger;
};
/** The cocokits {@link RangeCalendar} parts: the themed `CellTrigger` and the base parts. */
type RangeCalendarNamespace = Omit<typeof BaseRangeCalendar, 'CellTrigger'> & {
  readonly CellTrigger: typeof CalendarCellTrigger;
};

/**
 * The cocokits Calendar as a namespace: the themed `Calendar.CellTrigger` (it takes `dayTone`) and the base
 * `Calendar.Root`, `Calendar.Header`, `Calendar.PrevTrigger`, `Calendar.NextTrigger`, `Calendar.ViewTrigger`,
 * `Calendar.ViewTriggerIcon`, `Calendar.Heading`, `Calendar.Grid`, `Calendar.GridHead`, `Calendar.GridBody`,
 * `Calendar.HeadCell` and `Calendar.Cell`, which the theme styles.
 */
export const Calendar: CalendarNamespace = {
  Root: BaseCalendar.Root,
  Header: BaseCalendar.Header,
  PrevTrigger: BaseCalendar.PrevTrigger,
  NextTrigger: BaseCalendar.NextTrigger,
  ViewTrigger: BaseCalendar.ViewTrigger,
  ViewTriggerIcon: BaseCalendar.ViewTriggerIcon,
  Heading: BaseCalendar.Heading,
  Grid: BaseCalendar.Grid,
  GridHead: BaseCalendar.GridHead,
  GridBody: BaseCalendar.GridBody,
  HeadCell: BaseCalendar.HeadCell,
  Cell: BaseCalendar.Cell,
  CellTrigger: CalendarCellTrigger,
};

/** The cocokits Range calendar as a namespace: the same parts as the {@link Calendar}, with `RangeCalendar.Root`. */
export const RangeCalendar: RangeCalendarNamespace = {
  Root: BaseRangeCalendar.Root,
  Header: BaseRangeCalendar.Header,
  PrevTrigger: BaseRangeCalendar.PrevTrigger,
  NextTrigger: BaseRangeCalendar.NextTrigger,
  ViewTrigger: BaseRangeCalendar.ViewTrigger,
  ViewTriggerIcon: BaseRangeCalendar.ViewTriggerIcon,
  Heading: BaseRangeCalendar.Heading,
  Grid: BaseRangeCalendar.Grid,
  GridHead: BaseRangeCalendar.GridHead,
  GridBody: BaseRangeCalendar.GridBody,
  HeadCell: BaseRangeCalendar.HeadCell,
  Cell: BaseRangeCalendar.Cell,
  CellTrigger: CalendarCellTrigger,
};
