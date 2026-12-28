'use client';

import type { ReactElement } from 'react';
import type { CalendarPagerProps, CalendarPart } from './calendar.types';
import { useCalendarPager } from './use-calendar-pager';

function CalendarPrevTriggerImpl(props: CalendarPagerProps): ReactElement {
  return useCalendarPager('prevTrigger', 'Calendar.PrevTrigger', props);
}

/**
 * The button that shows the previous month, year or page of years. It renders a `<button type="button">` that holds
 * an icon.
 *
 * Its name depends on the view and comes from `labels`, unless you set your own `aria-label`. When the previous page
 * is before `min`, it gets `aria-disabled="true"` and keeps its focus. Content you give it replaces the icon. To
 * render another element, use `render` with a `<button>`. Native button props pass through, and `ref` reaches the
 * element.
 *
 * @example
 * <Calendar.PrevTrigger />
 * @cckPart prevTrigger
 * @param props - The PrevTrigger props.
 * @returns The rendered element.
 */
export const CalendarPrevTrigger: CalendarPart<CalendarPagerProps> = Object.assign(CalendarPrevTriggerImpl, {
  displayName: 'Calendar.PrevTrigger',
});
