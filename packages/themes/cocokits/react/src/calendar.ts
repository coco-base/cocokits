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
export const Calendar: CalendarNamespace = { ...BaseCalendar, CellTrigger: CalendarCellTrigger };

/** The cocokits Range calendar as a namespace: the same parts as the {@link Calendar}, with `RangeCalendar.Root`. */
export const RangeCalendar: RangeCalendarNamespace = { ...BaseRangeCalendar, CellTrigger: CalendarCellTrigger };
