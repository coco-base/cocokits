'use client';

import type { ReactElement } from 'react';
import type { CalendarRootProps } from './calendar-root.types';
import type { CalendarPart } from './calendar.types';
import { useCalendarRoot } from './use-calendar-root';

function CalendarRootImpl(props: CalendarRootProps): ReactElement {
  return useCalendarRoot('single', props);
}

/**
 * An inline calendar where the user picks one day. It renders a `<div role="group">` that holds the header and one
 * grid for each visible month, and gives the state to its parts.
 *
 * When it has no children, it draws the default layout. Write the parts out to change it. Control the day with
 * `value` and `onValueChange`, or set `defaultValue` and let the calendar keep it. The day is a `Date`; picking a day
 * keeps the time of the old value. Name the calendar with `aria-label` when the page has more than one.
 *
 * The arrow keys move between days, Page Up and Page Down move by a month, and Enter or Space picks the day. Native
 * `div` props pass through, and `ref` reaches the element.
 *
 * @example
 * <Calendar.Root aria-label="Appointment date" defaultValue={new Date(2026, 11, 6)} min="2026-12-01">
 *   <Calendar.Header>
 *     <Calendar.PrevTrigger />
 *     <Calendar.ViewTrigger>
 *       <Calendar.Heading />
 *       <Calendar.ViewTriggerIcon />
 *     </Calendar.ViewTrigger>
 *     <Calendar.NextTrigger />
 *   </Calendar.Header>
 *   <Calendar.Grid>
 *     <Calendar.GridHead>
 *       <Calendar.HeadCell />
 *     </Calendar.GridHead>
 *     <Calendar.GridBody>
 *       <Calendar.Cell>
 *         <Calendar.CellTrigger />
 *       </Calendar.Cell>
 *     </Calendar.GridBody>
 *   </Calendar.Grid>
 * </Calendar.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const CalendarRoot: CalendarPart<CalendarRootProps> = Object.assign(CalendarRootImpl, {
  displayName: 'Calendar.Root',
});
