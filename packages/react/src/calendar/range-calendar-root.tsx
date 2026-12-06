'use client';

import type { ReactElement } from 'react';
import type { RangeCalendarRootProps } from './calendar-root.types';
import type { CalendarPart } from './calendar.types';
import { useCalendarRoot } from './use-calendar-root';

function RangeCalendarRootImpl(props: RangeCalendarRootProps): ReactElement {
  return useCalendarRoot('range', props);
}

/**
 * An inline calendar where the user picks a start and an end day. It renders a `<div role="group">` that holds the
 * header and one grid for each visible month, and gives the state to its parts.
 *
 * The first pick sets the start; the range shows from there to the day under the pointer or the focus. The second pick
 * orders the two days and reports the range once. Escape drops the first pick. A range may not hold an unavailable
 * day unless `allowsNonContiguousRanges` is set. It takes the same parts as `Calendar.Root`.
 *
 * @example
 * <RangeCalendar.Root aria-label="Trip dates" numberOfMonths={2}>
 *   <RangeCalendar.Header>
 *     <RangeCalendar.PrevTrigger />
 *     <RangeCalendar.ViewTrigger />
 *     <RangeCalendar.NextTrigger />
 *   </RangeCalendar.Header>
 *   <RangeCalendar.Grid />
 * </RangeCalendar.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const RangeCalendarRoot: CalendarPart<RangeCalendarRootProps> = Object.assign(RangeCalendarRootImpl, {
  displayName: 'RangeCalendar.Root',
});
